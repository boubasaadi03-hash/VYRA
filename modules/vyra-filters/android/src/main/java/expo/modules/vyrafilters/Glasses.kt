package expo.modules.vyrafilters

import android.graphics.*
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.face.FaceDetection
import com.google.mlkit.vision.face.FaceDetectorOptions
import com.google.mlkit.vision.face.FaceLandmark
import com.oney.WebRTCModule.videoEffects.VideoFrameProcessor
import org.webrtc.JavaI420Buffer
import org.webrtc.VideoFrame
import java.nio.ByteBuffer
import kotlin.math.abs
import kotlin.math.hypot

object Glasses {
  @Volatile private var current = -1
  @Volatile var enabled = false
    set(value) {
      if (value && !field) current = (current + 1) % 4
      field = value
    }

  private val sprites by lazy { Array(4) { Art.render(it) } }

  private class State {
    @Volatile var busy = false
    @Volatile var points: FloatArray? = null
  }

  fun create(): VideoFrameProcessor {
    val detector = FaceDetection.getClient(
      FaceDetectorOptions.Builder()
        .setLandmarkMode(FaceDetectorOptions.LANDMARK_MODE_ALL)
        .build()
    )
    val state = State()

    return VideoFrameProcessor { frame, _ ->
      if (!enabled) return@VideoFrameProcessor same(frame)
      val i420 = frame.buffer.toI420() ?: return@VideoFrameProcessor same(frame)
      try {
        val w = i420.width
        val h = i420.height
        if (!state.busy) {
          state.busy = true
          val nv21 = ByteArray(w * h + 2 * ((w + 1) / 2) * ((h + 1) / 2)) { 128.toByte() }
          val y = i420.dataY.duplicate()
          for (row in 0 until h) {
            y.position(row * i420.strideY)
            y.get(nv21, row * w, w)
          }
          val rotation = frame.rotation
          val image = InputImage.fromByteArray(nv21, w, h, rotation, InputImage.IMAGE_FORMAT_NV21)
          detector.process(image)
            .addOnSuccessListener { faces ->
              val face = faces.firstOrNull()
              val a = face?.getLandmark(FaceLandmark.LEFT_EYE)?.position
              val b = face?.getLandmark(FaceLandmark.RIGHT_EYE)?.position
              val m = face?.getLandmark(FaceLandmark.MOUTH_BOTTOM)?.position
              state.points = if (a != null && b != null && m != null) {
                fun map(x: Float, yy: Float) = when (rotation) {
                  90 -> floatArrayOf(yy, h - 1 - x)
                  180 -> floatArrayOf(w - 1 - x, h - 1 - yy)
                  270 -> floatArrayOf(w - 1 - yy, x)
                  else -> floatArrayOf(x, yy)
                }
                val new = map(a.x, a.y) + map(b.x, b.y) + map(m.x, m.y)
                val old = state.points
                // smooth small movements to reduce shaking
                if (old != null && abs(new[0] - old[0]) + abs(new[1] - old[1]) < w / 8) {
                  FloatArray(6) { old[it] * 0.35f + new[it] * 0.65f }
                } else new
              } else null
            }
            .addOnCompleteListener { state.busy = false }
        }

        val p = state.points ?: return@VideoFrameProcessor same(frame)
        val out = JavaI420Buffer.allocate(w, h)
        val cw = (w + 1) / 2
        val ch = (h + 1) / 2
        copy(i420.dataY, i420.strideY, out.dataY, out.strideY, w, h)
        copy(i420.dataU, i420.strideU, out.dataU, out.strideU, cw, ch)
        copy(i420.dataV, i420.strideV, out.dataV, out.strideV, cw, ch)
        draw(out, p, sprites[current.coerceAtLeast(0)])
        VideoFrame(out, frame.rotation, frame.timestampNs)
      } finally {
        i420.release()
      }
    }
  }

  private fun same(frame: VideoFrame): VideoFrame {
    frame.buffer.retain()
    return VideoFrame(frame.buffer, frame.rotation, frame.timestampNs)
  }

  private fun copy(src: ByteBuffer, ss: Int, dst: ByteBuffer, ds: Int, w: Int, h: Int) {
    val s = src.duplicate()
    val d = dst.duplicate()
    val line = ByteArray(w)
    for (row in 0 until h) {
      s.position(row * ss)
      s.get(line)
      d.position(row * ds)
      d.put(line)
    }
  }

  private fun draw(buf: JavaI420Buffer, f: FloatArray, img: IntArray) {
    val mx = (f[0] + f[2]) / 2
    val my = (f[1] + f[3]) / 2
    val d = hypot(f[2] - f[0], f[3] - f[1])
    if (d < 8f) return
    val ux = (f[2] - f[0]) / d
    val uy = (f[3] - f[1]) / d
    var vx = -uy
    var vy = ux
    if ((f[4] - mx) * vx + (f[5] - my) * vy > 0) {
      vx = -vx
      vy = -vy
    }
    val k = 200f / d
    val reach = (d * 3.2f).toInt()
    for (y in (my.toInt() - reach).coerceAtLeast(0)..(my.toInt() + reach).coerceAtMost(buf.height - 1)) {
      for (x in (mx.toInt() - reach).coerceAtLeast(0)..(mx.toInt() + reach).coerceAtMost(buf.width - 1)) {
        val px = (320 + ((x - mx) * ux + (y - my) * uy) * k).toInt()
        val py = (540 - ((x - mx) * vx + (y - my) * vy) * k).toInt()
        if (px < 0 || px >= 640 || py < 0 || py >= 800) continue
        val c = img[py * 640 + px]
        val al = c ushr 24
        if (al == 0) continue
        val r = (c shr 16) and 255
        val g = (c shr 8) and 255
        val b = c and 255
        mix(buf.dataY, y * buf.strideY + x, ((66 * r + 129 * g + 25 * b + 128) shr 8) + 16, al)
        if (x % 2 == 0 && y % 2 == 0) {
          mix(buf.dataU, y / 2 * buf.strideU + x / 2, ((-38 * r - 74 * g + 112 * b + 128) shr 8) + 128, al)
          mix(buf.dataV, y / 2 * buf.strideV + x / 2, ((112 * r - 94 * g - 18 * b + 128) shr 8) + 128, al)
        }
      }
    }
  }

  private fun mix(buf: ByteBuffer, i: Int, v: Int, a: Int) {
    val old = buf.get(i).toInt() and 255
    buf.put(i, (old + (v - old) * a / 255).toByte())
  }
}

private object Art {
  private fun fill(c: Long) = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = c.toInt() }

  private fun line(c: Long, width: Float) = fill(c).apply {
    style = Paint.Style.STROKE
    strokeWidth = width
    strokeCap = Paint.Cap.ROUND
    strokeJoin = Paint.Join.ROUND
  }

  private fun grad(y0: Float, y1: Float, a: Long, b: Long) = fill(0xFFFFFFFF).apply {
    shader = LinearGradient(0f, y0, 0f, y1, a.toInt(), b.toInt(), Shader.TileMode.CLAMP)
  }

  fun render(style: Int): IntArray {
    val bmp = Bitmap.createBitmap(640, 800, Bitmap.Config.ARGB_8888)
    val c = Canvas(bmp)
    // draw the left half, then mirror it
    for (side in 0..1) {
      c.save()
      if (side == 1) c.scale(-1f, 1f, 320f, 0f)
      when (style) {
        0 -> aviator(c)
        1 -> hearts(c)
        2 -> crown(c)
        else -> cat(c)
      }
      c.restore()
    }
    val pixels = IntArray(640 * 800)
    bmp.getPixels(pixels, 0, 640, 0, 0, 640, 800)
    bmp.recycle()
    return pixels
  }

  private fun aviator(c: Canvas) {
    val lens = Path().apply {
      moveTo(135f, 500f)
      quadTo(220f, 480f, 305f, 505f)
      cubicTo(310f, 590f, 260f, 640f, 210f, 632f)
      cubicTo(155f, 620f, 128f, 565f, 135f, 500f)
      close()
    }
    c.drawPath(lens, grad(490f, 635f, 0xF0101028, 0x909B5CF6))
    c.drawPath(lens, line(0xFFFFD36A, 9f))
    c.drawLine(165f, 535f, 205f, 510f, line(0xAAFFFFFF, 10f))
    c.drawLine(300f, 500f, 322f, 495f, line(0xFFFFD36A, 8f))
    c.drawLine(135f, 505f, 40f, 485f, line(0xFFFFD36A, 11f))
  }

  private fun hearts(c: Canvas) {
    val heart = Path().apply {
      moveTo(215f, 625f)
      cubicTo(95f, 550f, 130f, 440f, 215f, 505f)
      cubicTo(300f, 440f, 335f, 550f, 215f, 625f)
      close()
    }
    c.drawPath(heart, grad(470f, 625f, 0xD0FF4FA3, 0xB07C3AED))
    c.drawPath(heart, line(0xFFFFFFFF, 9f).apply { setShadowLayer(22f, 0f, 0f, 0xFFFF2D95.toInt()) })
    c.drawCircle(175f, 515f, 11f, fill(0xCCFFFFFF))
    c.drawLine(285f, 515f, 322f, 505f, line(0xFFFF8CC6, 9f))
    c.drawLine(140f, 520f, 40f, 495f, line(0xFFFF8CC6, 10f))
  }

  private fun crown(c: Canvas) {
    val body = Path().apply {
      moveTo(322f, 270f)
      lineTo(150f, 270f)
      lineTo(120f, 110f)
      lineTo(225f, 180f)
      lineTo(322f, 55f)
      close()
    }
    c.drawPath(body, grad(60f, 275f, 0xFFFFF3A6, 0xFFD98E04))
    c.drawRoundRect(145f, 232f, 322f, 278f, 8f, 8f, grad(232f, 278f, 0xFFFFCF40, 0xFF9A5B00))
    c.drawCircle(120f, 108f, 19f, grad(90f, 128f, 0xFFFFFFFF, 0xFFFFB300))
    c.drawCircle(320f, 55f, 22f, grad(33f, 77f, 0xFFFFFFFF, 0xFFFFB300))
    c.drawCircle(220f, 255f, 15f, grad(240f, 270f, 0xFF7DF9FF, 0xFF0369A1))
    c.drawCircle(320f, 255f, 19f, grad(236f, 274f, 0xFFFF7A9C, 0xFFB00030))
    c.drawLine(165f, 175f, 175f, 215f, line(0x99FFFFFF, 9f))
  }

  private fun cat(c: Canvas) {
    val outer = Path().apply {
      moveTo(75f, 300f)
      quadTo(60f, 140f, 108f, 75f)
      quadTo(210f, 105f, 260f, 215f)
      close()
    }
    val inner = Path().apply {
      moveTo(112f, 262f)
      quadTo(98f, 165f, 122f, 128f)
      quadTo(185f, 150f, 220f, 218f)
      close()
    }
    c.drawPath(outer, grad(75f, 300f, 0xFF5B3A55, 0xFF1F121D))
    c.drawPath(inner, grad(128f, 262f, 0xFFFFC2DA, 0xFFF0609E))
    c.drawOval(120f, 620f, 215f, 675f, fill(0x55FF5C8A))
    c.drawOval(290f, 650f, 350f, 690f, grad(650f, 690f, 0xFFFF9EC4, 0xFFD6336C))
    c.drawLine(235f, 685f, 75f, 655f, line(0xEEFFFFFF, 6f))
    c.drawLine(235f, 710f, 85f, 720f, line(0xEEFFFFFF, 6f))
  }
}
