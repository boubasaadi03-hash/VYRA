package expo.modules.vyrafilters

import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.face.FaceDetection
import com.google.mlkit.vision.face.FaceDetectorOptions
import com.google.mlkit.vision.face.FaceLandmark
import com.oney.WebRTCModule.videoEffects.VideoFrameProcessor
import org.webrtc.JavaI420Buffer
import org.webrtc.VideoFrame
import java.nio.ByteBuffer
import kotlin.math.abs
import kotlin.math.floor
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min

object Glasses {
  @Volatile private var style = -1
  @Volatile var enabled = false
    set(value) {
      if (value && !field) style = (style + 1) % 4
      field = value
    }

  // colors as Y, U, V
  private val black = intArrayOf(16, 128, 128)
  private val gold = intArrayOf(182, 32, 166)
  private val pink = intArrayOf(152, 139, 188)

  private class State {
    @Volatile var busy = false
    // buffer coordinates: eye1, eye2, mouth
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
                map(a.x, a.y) + map(b.x, b.y) + map(m.x, m.y)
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
        draw(out, p, style)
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

  private fun draw(buf: JavaI420Buffer, f: FloatArray, s: Int) {
    val mx = (f[0] + f[2]) / 2
    val my = (f[1] + f[3]) / 2
    val d = hypot(f[2] - f[0], f[3] - f[1])
    if (d < 8f) return
    val ux = (f[2] - f[0]) / d
    val uy = (f[3] - f[1]) / d
    var vx = -uy
    var vy = ux
    // "up" points away from the mouth
    if ((f[4] - mx) * vx + (f[5] - my) * vy > 0) {
      vx = -vx
      vy = -vy
    }
    val low = if (s < 2) -0.5f else 1.1f
    val high = if (s < 2) 0.5f else 2.0f
    val xs = ArrayList<Float>()
    val ys = ArrayList<Float>()
    for (a in floatArrayOf(-1.3f, 1.3f)) {
      for (b in floatArrayOf(low, high)) {
        xs.add(mx + (ux * a + vx * b) * d)
        ys.add(my + (uy * a + vy * b) * d)
      }
    }
    for (y in max(0, ys.minOrNull()!!.toInt())..min(buf.height - 1, ys.maxOrNull()!!.toInt())) {
      for (x in max(0, xs.minOrNull()!!.toInt())..min(buf.width - 1, xs.maxOrNull()!!.toInt())) {
        val a = ((x - mx) * ux + (y - my) * uy) / d
        val b = ((x - mx) * vx + (y - my) * vy) / d
        val c = color(s, a, b) ?: continue
        buf.dataY.put(y * buf.strideY + x, c[0].toByte())
        buf.dataU.put((y / 2) * buf.strideU + x / 2, c[1].toByte())
        buf.dataV.put((y / 2) * buf.strideV + x / 2, c[2].toByte())
      }
    }
  }

  private fun color(s: Int, a: Float, b: Float): IntArray? {
    val side = abs(a)
    val r = hypot(side - 0.5f, b)
    when (s) {
      0 -> if (abs(r - 0.38f) <= 0.05f || (side < 0.14f && abs(b) < 0.04f)) return black
      1 -> if (r <= 0.43f || ((side < 0.1f || side in 0.9f..1.3f) && abs(b - 0.08f) < 0.05f)) return black
      2 -> {
        val k = (a + 0.9f) / 0.45f
        val top = 1.45f + 0.4f * abs(2 * (k - floor(k)) - 1)
        if (side <= 0.9f && b >= 1.2f && b <= top) return gold
      }
      else -> {
        val x = abs(side - 0.75f)
        val h = b - 1.1f
        if (h in 0f..0.8f && x <= 0.4f * (1 - h / 0.8f)) {
          return if (h < 0.5f && x < 0.2f * (1 - h / 0.5f)) pink else black
        }
      }
    }
    return null
  }
}
