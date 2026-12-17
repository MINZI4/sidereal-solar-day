# 恒星日与太阳日

项目创始人 [MINZI4](https://github.com/MINZI4)

这是一个可离线打开的地日运动交互模型。它用同一套自转、公转几何比较恒星日与平均太阳日，支持三维视角、北极夹角特写、地表天空视角、时间轴、双钟对照和无障碍键盘操作。页面提供中英文切换；首次打开时跟随浏览器语言，也可以手动切换，选择会保存在当前浏览器中。

## 使用

直接用浏览器打开 `index.html`。所有脚本和数据都在本目录中，不需要构建工具或网络连接。

拖动主图旋转，右键或 Shift 拖动平移，滚轮缩放；聚焦画布后可用方向键旋转、`+`/`-` 缩放、空格播放。地表视角支持拖动环视。页面尊重 `prefers-reduced-motion`。

在时间轴上选择起止时刻并分别按 A 和 B，点「循环」重播该段。金色末段采用放大的时间比例。地表视角默认面南，时角东负西正。双钟从起始正午计时，每个周期计 24 小时。

## 科学说明

模型采用匀速圆轨道、垂直轨道面的地轴和赤道观察点。平均太阳日取 86,400 秒，公转周期取约 365.25636 个平均太阳日，由此得到约 86,164.10 秒的恒星日。大小、距离、纹理、银河和晨昏效果是教学示意，不对应具体日期或地点；角度读数来自模型几何计算。

## 素材与许可

- 背景星空：David Nash / Astronexus 的 [HYG Database v4.1](https://github.com/astronexus/HYG-Database)，派生星表按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 共享。
- 银河底图：NASA Scientific Visualization Studio / Ernie Wright 的 [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/)。
- 球面纹理：[Solar System Scope](https://www.solarsystemscope.com/textures/)，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。
- 科学参考：[U.S. Naval Observatory sidereal time](https://aa.usno.navy.mil/data/siderealtime) 和 [mean/apparent solar time](https://aa.usno.navy.mil/faq/eqtime)。

星表筛选至视星等 6.55，量化赤经、赤纬、星等和色指数后存为 `stars.js`。银河底图降低亮度，地球合成昼夜与云层纹理，太阳增加边缘明暗和光晕。素材许可适用于对应素材。
