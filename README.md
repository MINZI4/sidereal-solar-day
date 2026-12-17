# 恒星日与太阳日

**[打开交互模型](https://minzi4.github.io/sidereal-solar-day/)**

项目创始人 [MINZI4](https://github.com/MINZI4)

这个模型用地球的自转和公转对比恒星日与太阳日。你可以看到：地球自转一圈后，还要多转约一度，太阳才再次经过当地子午线。

## 使用

想离线使用？在 GitHub 上点 **Code → Download ZIP**，解压整个压缩包，再双击文件夹里的 `index.html`。

在主图上拖动旋转、滚轮缩放。点一下画布，再按空格播放。

按住 Shift 或右键拖动可以平移；用方向键旋转，用 `+`、`-` 缩放。地表视角可拖动环视。页面尊重系统的减少动态效果设置。

在时间轴上用 A 和 B 标记起止，再点「循环」重播。金色末段放慢了，方便看清多出来的那一小段。地表视角默认面南，时角东负西正；双钟从起始正午计时，每个周期计 24 小时。

## 科学说明

模型采用匀速圆轨道、垂直轨道面的地轴和赤道观察点。平均太阳日取 86,400 秒，公转周期取约 365.25636 个平均太阳日，由此得到约 86,164.10 秒的恒星日。大小、距离、纹理、银河和晨昏效果是教学示意，不对应具体日期或地点；角度读数来自模型几何计算。

## 素材与许可

- 背景星空：David Nash / Astronexus 的 [HYG Database v4.1](https://github.com/astronexus/HYG-Database)，派生星表按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 共享。
- 银河底图：NASA Scientific Visualization Studio / Ernie Wright 的 [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/)。
- 球面纹理：[Solar System Scope](https://www.solarsystemscope.com/textures/)，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。
- 科学参考：[U.S. Naval Observatory sidereal time](https://aa.usno.navy.mil/data/siderealtime) 和 [mean/apparent solar time](https://aa.usno.navy.mil/faq/eqtime)。

星表筛选至视星等 6.55，量化赤经、赤纬、星等和色指数后存为 `stars.js`。银河底图降低亮度，地球合成昼夜与云层纹理，太阳增加边缘明暗和光晕。素材许可适用于对应素材。
