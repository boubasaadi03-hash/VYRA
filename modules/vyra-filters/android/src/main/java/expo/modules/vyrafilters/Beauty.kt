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
import kotlin.math.max
import kotlin.math.min

object Beauty {
  // smoothing strength: 0.0 to 1.0
  private const val SMOOTH = 0.9f
  private const val MAKEUP = true

  private class Mask(val w: Int, val h: Int, val pixels: IntArray, val box: Rect)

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

      // integral images over the face area only
      val r = (face.box.width() / 14).coerceIn(3, 14)
      val x0 = (face.box.left * 2 - r).coerceIn(0, w - 1)
      val x1 = (face.box.right * 2 + r).coerceIn(x0 + 1, w)
      val y0 = (face.box.top * 2 - r).coerceIn(0, h - 1)
      val y1 = (face.box.bottom * 2 + r).coerceIn(y0 + 1, h)
      val sw = x1 - x0 + 1
      val sum = IntArray(sw * (y1 - y0 + 1))
      val sq = LongArray(sum.size)
      for (row in 1..y1 - y0) {
        var s = 0
        var q = 0L
        for (col in 1..x1 - x0) {
          val p = y[(y0 + row - 1) * w + x0 + col - 1].toInt() and 255
          s += p
          q += (p * p).toLong()
          val i = row * sw + col
          sum[i] = sum[i - sw] + s
          sq[i] = sq[i - sw] + q
        }
      }

      for (row in y0 until y1) {
        for (x in x0 until x1) {
          val skin = (face.pixels[row / 2 * cw + x / 2] shr 16) and 255
          if (skin == 0) continue
          val a = max(x - r, x0) - x0
          val b = min(x + r + 1, x1) - x0
          val c = max(row - r, y0) - y0
          val d = min(row + r + 1, y1) - y0
          val n = (b - a) * (d - c)
          val s = sum[d * sw + b] - sum[c * sw + b] - sum[d * sw + a] + sum[c * sw + a]
          val q = sq[d * sw + b] - sq[c * sw + b] - sq[d * sw + a] + sq[c * sw + a]
          val mean = s.toFloat() / n
          val variance = (q.toFloat() / n - mean * mean).coerceAtLeast(0f)
          val i = row * w + x
          val center = y[i].toInt() and 255
          // flat skin gets smoothed, strong edges stay sharp
          val keep = variance / (variance + 220f)
          val soft = mean + keep * (center - mean)
          var value = center + (soft - center) * SMOOTH
          // lift shadows and reduce shine
          value += value * (255f - value) / 650f
          if (value > 190f) value = 190f + (value - 190f) * 0.65f
          result[i] = (center + (value - center) * skin / 255f).toInt().coerceIn(0, 255).toByte()
        }
      }

      // even out redness
      val su = u.copyOf()
      val sv = v.copyOf()
      for (row in face.box.top.coerceAtLeast(2) until face.box.bottom.coerceAtMost(ch - 2)) {
        for (x in face.box.left.coerceAtLeast(2) until face.box.right.coerceAtMost(cw - 2)) {
          val i = row * cw + x
          val skin = (face.pixels[i] shr 16) and 255
          if (skin == 0) continue
          var a = 0
          var b = 0
          for (dy in -2..2 step 2) {
            for (dx in -2..2 step 2) {
              a += u[i + dy * cw + dx].toInt() and 255
              b += v[i + dy * cw + dx].toInt() and 255
            }
          }
          val u0 = u[i].toInt() and 255
          val v0 = v[i].toInt() and 255
          su[i] = (u0 + (a / 9 - u0) * skin / 255).toByte()
          sv[i] = (v0 + (b / 9 - v0) * skin / 255).toByte()
        }
      }

      if (MAKEUP) {
        for (i in 0 until cw * ch) {
          val lips = (face.pixels[i] shr 8) and 255
          val blush = face.pixels[i] and 255
          if (lips + blush == 0) continue
          val red = (sv[i].toInt() and 255) + lips * 10 / 255 + blush * 6 / 255
          sv[i] = red.coerceAtMost(255).toByte()
        }
      }

      val out = JavaI420Buffer.allocate(w, h)
      write(result, out.dataY, out.strideY, w, h)
      write(su, out.dataU, out.strideU, cw, ch)
      write(sv, out.dataV, out.strideV, cw, ch)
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

    val bounds = RectF(face.boundingBox)
    m.mapRect(bounds)
    val box = Rect()
    bounds.roundOut(box)
    box.inset(-mw / 30, -mw / 30)
    box.intersect(0, 0, mw, mh)

    val pixels = IntArray(mw * mh)
    bmp.getPixels(pixels, 0, mw, 0, 0, mw, mh)
    bmp.recycle()
    return Mask(mw, mh, pixels, box)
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
