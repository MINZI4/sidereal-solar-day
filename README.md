# 恒星日与太阳日 · Sidereal and Solar Days

项目创始人 / Created by [MINZI4](https://github.com/MINZI4)

这是一个可离线打开的地日运动交互模型。它用同一套自转、公转几何比较恒星日与平均太阳日，支持三维视角、北极夹角特写、地表天空视角、时间轴、双钟对照和无障碍键盘操作。页面提供中英文切换；首次打开时跟随浏览器语言，也可以手动切换，选择会保存在当前浏览器中。

This is a self-contained offline Earth–Sun motion model. The same spin/orbit geometry compares a sidereal day with a mean solar day. It includes a 3D view, north-pole angle detail, surface-sky view, timeline, paired clocks, and keyboard-accessible controls. Use the language button to switch between Chinese and English; the first visit follows the browser language and the choice is remembered locally.

## 使用 · Use

直接用浏览器打开 `index.html`。所有脚本和数据都在本目录中，不需要构建工具或网络连接。

Open `index.html` directly in a browser. All scripts and data are in this folder; no build tool or network connection is required.

拖动主图旋转，右键或 Shift 拖动平移，滚轮缩放；聚焦画布后可用方向键旋转、`+`/`-` 缩放、空格播放。地表视角支持拖动环视。页面尊重 `prefers-reduced-motion`。

Drag the main view to rotate, right-click or hold Shift to pan, and scroll to zoom. With the canvas focused, use the arrow keys, `+`/`-`, and Space to rotate, zoom, and play. Drag the surface view to look around. The page respects `prefers-reduced-motion`.

在时间轴上选择起止时刻并分别按 A 和 B，点「循环」重播该段。金色末段采用放大的时间比例。地表视角默认面南，时角东负西正。双钟从起始正午计时，每个周期计 24 小时。

Choose two times and mark them with A and B, then select Loop. The gold segment uses an expanded time scale. The sky view faces south by default, with negative hour angles east and positive west. The clocks count 24 hours per cycle from the starting noon.

## 科学说明 · Scientific notes

模型采用匀速圆轨道、垂直轨道面的地轴和赤道观察点。平均太阳日取 86,400 秒，公转周期取约 365.25636 个平均太阳日，由此得到约 86,164.10 秒的恒星日。大小、距离、纹理、银河和晨昏效果是教学示意，不对应具体日期或地点；角度读数来自模型几何计算。

The model uses a uniform circular orbit, an axis perpendicular to the orbital plane, and an equatorial observer. A mean solar day is 86,400 seconds and the orbital period is about 365.25636 mean solar days, giving a sidereal period of about 86,164.10 seconds. Sizes, distances, textures, the Milky Way, and lighting are illustrative; they do not represent a particular date or location. Angle readouts are calculated from the model geometry.

## 素材与许可 · Attributions and source terms

- 背景星空：David Nash / Astronexus 的 [HYG Database v4.1](https://github.com/astronexus/HYG-Database)，派生星表按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 共享。
- 银河底图：NASA Scientific Visualization Studio / Ernie Wright 的 [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/)。
- 球面纹理：[Solar System Scope](https://www.solarsystemscope.com/textures/)，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。
- 科学参考：[U.S. Naval Observatory sidereal time](https://aa.usno.navy.mil/data/siderealtime) 和 [mean/apparent solar time](https://aa.usno.navy.mil/faq/eqtime)。

- Background sky: David Nash / Astronexus [HYG Database v4.1](https://github.com/astronexus/HYG-Database); the derived star table is shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Milky Way map: NASA Scientific Visualization Studio / Ernie Wright, [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/).
- Sphere textures: [Solar System Scope](https://www.solarsystemscope.com/textures/), used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Scientific references: [U.S. Naval Observatory sidereal time](https://aa.usno.navy.mil/data/siderealtime) and [mean/apparent solar time](https://aa.usno.navy.mil/faq/eqtime).

星表筛选至视星等 6.55，量化赤经、赤纬、星等和色指数后存为 `stars.js`。银河底图降低亮度，地球合成昼夜与云层纹理，太阳增加边缘明暗和光晕。素材许可适用于对应素材。

The derived `stars.js` table includes stars down to magnitude 6.55 with quantized coordinates, magnitudes and colour indices. The Milky Way is dimmed. Earth combines day, night and cloud layers. The Sun has added limb shading and glow. The licences above apply to the respective assets.
