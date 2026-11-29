package expo.modules.vyrafilters

import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.face.FaceDetection
import com.google.mlkit.vision.face.FaceDetectorOptions
import com.google.mlkit.vision.face.FaceLandmark
import com.oney.WebRTCModule.videoEffects.VideoFrameProcessor
import org.webrtc.JavaI420Buffer
import org.webrtc.VideoFrame
import java.nio.ByteBuffer
import kotlin.math.hypot

object Glasses {
  @Volatile var enabled = false

  private class State {
    @Volatile var busy = false
    // eyes in buffer coordinates: x1, y1, x2, y2
    @Volatile var eyes: FloatArray? = null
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
          // grayscale NV21 copy for face detection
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
              state.eyes = if (a != null && b != null) {
                // upright image -> unrotated buffer
                fun map(x: Float, yy: Float) = when (rotation) {
                  90 -> floatArrayOf(yy, h - 1 - x)
                  180 -> floatArrayOf(w - 1 - x, h - 1 - yy)
                  270 -> floatArrayOf(w - 1 - yy, x)
                  else -> floatArrayOf(x, yy)
                }
                map(a.x, a.y) + map(b.x, b.y)
              } else null
            }
            .addOnCompleteListener { state.busy = false }
        }

        val e = state.eyes ?: return@VideoFrameProcessor same(frame)
        val out = JavaI420Buffer.allocate(w, h)
        val cw = (w + 1) / 2
        val ch = (h + 1) / 2
        copy(i420.dataY, i420.strideY, out.dataY, out.strideY, w, h)
        copy(i420.dataU, i420.strideU, out.dataU, out.strideU, cw, ch)
        copy(i420.dataV, i420.strideV, out.dataV, out.strideV, cw, ch)
        draw(out, e)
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

  // two black rings joined by a bridge
  private fun draw(buf: JavaI420Buffer, e: FloatArray) {
    val dist = hypot(e[2] - e[0], e[3] - e[1])
    if (dist < 8f) return
    val r = dist * 0.38f
    val t = dist * 0.05f
    val ux = (e[2] - e[0]) / dist
    val uy = (e[3] - e[1]) / dist
    for (i in 0..1) ring(buf, e[i * 2], e[i * 2 + 1], r, t)
    var s = r
    while (s <= dist - r) {
      dot(buf, e[0] + ux * s, e[1] + uy * s, t)
      s += 1f
    }
  }

  private fun ring(buf: JavaI420Buffer, cx: Float, cy: Float, r: Float, t: Float) {
    for (y in (cy - r - t).toInt()..(cy + r + t).toInt()) {
      for (x in (cx - r - t).toInt()..(cx + r + t).toInt()) {
        if (kotlin.math.abs(hypot(x - cx, y - cy) - r) <= t) pixel(buf, x, y)
      }
    }
  }

  private fun dot(buf: JavaI420Buffer, cx: Float, cy: Float, t: Float) {
    for (y in (cy - t).toInt()..(cy + t).toInt()) {
      for (x in (cx - t).toInt()..(cx + t).toInt()) pixel(buf, x, y)
    }
  }

  private fun pixel(buf: JavaI420Buffer, x: Int, y: Int) {
    if (x < 0 || y < 0 || x >= buf.width || y >= buf.height) return
    buf.dataY.put(y * buf.strideY + x, 16.toByte())
    buf.dataU.put((y / 2) * buf.strideU + x / 2, 128.toByte())
    buf.dataV.put((y / 2) * buf.strideV + x / 2, 128.toByte())
  }
}
