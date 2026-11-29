package expo.modules.vyrafilters

import com.oney.WebRTCModule.videoEffects.ProcessorProvider
import com.oney.WebRTCModule.videoEffects.VideoFrameProcessorFactoryInterface
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class VyraFiltersModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("VyraFilters")

    Function("register") {
      ProcessorProvider.addProcessor("vyraGlasses", object : VideoFrameProcessorFactoryInterface {
        override fun build() = Glasses.create()
      })
    }

    Function("setEnabled") { on: Boolean ->
      Glasses.enabled = on
    }
  }
}
