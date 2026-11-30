package expo.modules.vyrafilters

import android.graphics.*
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.face.Face
import com.google.mlkit.vision.face.FaceContour
import com.google.mlkit.vision.face.FaceDetection
import com.google.mlkit.vision.face.FaceDetectorOptions
import org.webrtc.JavaI420Buffer
import org.webrtc.VideoFrame
import java.nio.ByteBuffer
import kotlin.math.abs

object Beauty {
  // set to false to disable lips color and blush
  private const val MAKEUP = true

  private class Mask(val w: Int, val h: Int, val pixels: IntArray)

  @Volatile private var busy = false
  @Volatile private var mask: Mask? = null

  private val detector by lazy {
    FaceDetection.getClient(
      FaceDetectorOptions.Builder()
        .setContourMode(FaceDetectorOptions.CONTOUR_MODE_ALL)
        .build()
    )
  }

  fun apply(frame: VideoFrame): VideoFrame? {
    val src = frame.buffer.toI420() ?: return null
    try {
      val w = src.width
      val h = src.height
      val cw = (w + 1) / 2
      val ch = (h + 1) / 2
      val y = read(src.dataY, src.strideY, w, h)
      if (!busy) detect(y, w, h, frame.rotation)
      val face = mask?.takeIf { it.w == cw && it.h == ch } ?: return null
      val u = read(src.dataU, src.strideU, cw, ch)
      val v = read(src.dataV, src.strideV, cw, ch)
      val result = y.copyOf()
      val steps = intArrayOf(-3, 0, 3)

      for (row in 3 until h - 3) {
        for (x in 3 until w - 3) {
          val skin = (face.pixels[row / 2 * cw + x / 2] shr 16) and 255
          if (skin == 0) continue
          val i = row * w + x
          val center = y[i].toInt() and 255
          var sum = 0
          var n = 0
          for (dy in steps) {
            for (dx in steps) {
              val s = y[i + dy * w + dx].toInt() and 255
              if (abs(s - center) < 18) {
                sum += s
                n++
              }
            }
          }
          // keep beard, brows and eyes sharp
          val keep = ((center - 60) * 4).coerceIn(0, 255)
          val smooth = (center + 3 * (sum / n)) / 4
          var value = center + (smooth - center) * keep / 255
          value += value * (255 - value) / 1100 * keep / 255
          result[i] = (center + (value - center) * skin / 255).toByte()
        }
      }

      if (MAKEUP) {
        for (i in 0 until cw * ch) {
          val lips = (face.pixels[i] shr 8) and 255
          val blush = face.pixels[i] and 255
          if (lips + blush == 0) continue
          val red = (v[i].toInt() and 255) + lips * 14 / 255 + blush * 8 / 255
          v[i] = red.coerceAtMost(255).toByte()
        }
      }

      val out = JavaI420Buffer.allocate(w, h)
      write(result, out.dataY, out.strideY, w, h)
      write(u, out.dataU, out.strideU, cw, ch)
      write(v, out.dataV, out.strideV, cw, ch)
      return VideoFrame(out, frame.rotation, frame.timestampNs)
    } finally {
      src.release()
    }
  }

  private fun detect(y: ByteArray, w: Int, h: Int, rotation: Int) {
    busy = true
    val nv21 = y.copyOf(w * h + 2 * ((w + 1) / 2) * ((h + 1) / 2))
    nv21.fill(128.toByte(), w * h)
    detector.process(InputImage.fromByteArray(nv21, w, h, rotation, InputImage.IMAGE_FORMAT_NV21))
      .addOnSuccessListener { faces ->
        mask = faces.firstOrNull()?.let { paint(it, w, h, rotation) }
      }
      .addOnCompleteListener { busy = false }
  }

  // red = skin, green = lips, blue = blush (half size)
  private fun paint(face: Face, w: Int, h: Int, rotation: Int): Mask {
    val mw = (w + 1) / 2
    val mh = (h + 1) / 2
    val bmp = Bitmap.createBitmap(mw, mh, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bmp)
    canvas.drawColor(Color.BLACK)
    val m = Matrix()
    when (rotation) {
      90 -> m.setValues(floatArrayOf(0f, 1f, 0f, -1f, 0f, h - 1f, 0f, 0f, 1f))
      180 -> m.setValues(floatArrayOf(-1f, 0f, w - 1f, 0f, -1f, h - 1f, 0f, 0f, 1f))
      270 -> m.setValues(floatArrayOf(0f, -1f, w - 1f, 1f, 0f, 0f, 0f, 0f, 1f))
    }
    m.postScale(0.5f, 0.5f)

    fun shape(color: Int, blur: Float, vararg types: Int) {
      val points = ArrayList<PointF>()
      types.forEachIndexed { index, type ->
        val p = face.getContour(type)?.points ?: return
        points.addAll(if (index == 0) p else p.reversed())
      }
      val path = Path()
      points.forEachIndexed { index, p ->
        if (index == 0) path.moveTo(p.x, p.y) else path.lineTo(p.x, p.y)
      }
      path.close()
      path.transform(m)
      canvas.drawPath(path, brush(color, blur))
    }

    shape(Color.RED, mw / 40f, FaceContour.FACE)
    shape(Color.GREEN, 2f, FaceContour.UPPER_LIP_TOP, FaceContour.UPPER_LIP_BOTTOM)
    shape(Color.GREEN, 2f, FaceContour.LOWER_LIP_TOP, FaceContour.LOWER_LIP_BOTTOM)

    val radius = (face.boundingBox.width() * 0.05f).coerceAtLeast(2f)
    for (type in intArrayOf(FaceContour.LEFT_CHEEK, FaceContour.RIGHT_CHEEK)) {
      val p = face.getContour(type)?.points?.firstOrNull() ?: continue
      val xy = floatArrayOf(p.x, p.y)
      m.mapPoints(xy)
      canvas.drawCircle(xy[0], xy[1], radius, brush(Color.BLUE, radius))
    }

    val pixels = IntArray(mw * mh)
    bmp.getPixels(pixels, 0, mw, 0, 0, mw, mh)
    bmp.recycle()
    return Mask(mw, mh, pixels)
  }

  private fun brush(c: Int, blur: Float) = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    color = c
    xfermode = PorterDuffXfermode(PorterDuff.Mode.ADD)
    maskFilter = BlurMaskFilter(blur, BlurMaskFilter.Blur.NORMAL)
  }

  private fun read(buf: ByteBuffer, stride: Int, w: Int, h: Int): ByteArray {
    val data = ByteArray(w * h)
    val b = buf.duplicate()
    for (row in 0 until h) {
      b.position(row * stride)
      b.get(data, row * w, w)
    }
    return data
  }

  private fun write(data: ByteArray, buf: ByteBuffer, stride: Int, w: Int, h: Int) {
    val b = buf.duplicate()
    for (row in 0 until h) {
      b.position(row * stride)
      b.put(data, row * w, w)
    }
  }
}
