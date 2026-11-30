package expo.modules.vyrafilters

import com.oney.WebRTCModule.videoEffects.ProcessorProvider
import com.oney.WebRTCModule.videoEffects.VideoFrameProcessor
import com.oney.WebRTCModule.videoEffects.VideoFrameProcessorFactoryInterface
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class VyraFiltersModule : Module() {
  @Volatile private var beauty = false

  override fun definition() = ModuleDefinition {
    Name("VyraFilters")

    Function("register") {
      ProcessorProvider.addProcessor("vyraGlasses", object : VideoFrameProcessorFactoryInterface {
        override fun build(): VideoFrameProcessor {
          val filters = Glasses.create()
          return VideoFrameProcessor { frame, helper ->
            val smooth = if (beauty) Beauty.apply(frame) else null
            val result = filters.process(smooth ?: frame, helper)
            smooth?.release()
            result
          }
        }
      })
    }

    Function("setEnabled") { on: Boolean ->
      Glasses.enabled = on
    }

    Function("setBeauty") { on: Boolean ->
      beauty = on
    }
  }
}
