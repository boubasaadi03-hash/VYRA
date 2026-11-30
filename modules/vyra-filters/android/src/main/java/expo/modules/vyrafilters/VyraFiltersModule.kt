package expo.modules.vyrafilters

import org.webrtc.JavaI420Buffer
import org.webrtc.VideoFrame
import java.nio.ByteBuffer
import kotlin.math.abs

object Beauty {
  fun apply(frame: VideoFrame): VideoFrame? {
    val src = frame.buffer.toI420() ?: return null
    try {
      val w = src.width
      val h = src.height
      val cw = (w + 1) / 2
      val ch = (h + 1) / 2
      val y = read(src.dataY, src.strideY, w, h)
      val u = read(src.dataU, src.strideU, cw, ch)
      val v = read(src.dataV, src.strideV, cw, ch)
      val result = y.copyOf()
      val steps = intArrayOf(-4, 0, 4)

      for (row in 4 until h - 4) {
        for (x in 4 until w - 4) {
          val c = row / 2 * cw + x / 2
          // smooth skin-colored pixels only
          if ((u[c].toInt() and 255) !in 77..127 || (v[c].toInt() and 255) !in 133..173) continue
          val center = y[row * w + x].toInt() and 255
          var sum = 0
          var n = 0
          for (dy in steps) {
            for (dx in steps) {
              val s = y[(row + dy) * w + x + dx].toInt() and 255
              if (abs(s - center) < 24) {
                sum += s
                n++
              }
            }
          }
          val soft = (center + 3 * (sum / n)) / 4
          result[row * w + x] = (soft + (235 - soft).coerceAtLeast(0) / 12).toByte()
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

3) استبدل كل محتوى هذا الملف:
https://github.com/boubasaadi03-hash/VYRA/edit/face-filters/modules/vyra-filters/android/src/main/java/expo/modules/vyrafilters/VyraFiltersModule.kt
