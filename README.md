# 柚子英语

[打开网页版](https://impulseeee.github.io/yuzu-english/) · [下载 Android 版 APK](https://github.com/impulseeee/yuzu-english/releases/download/v1.0.0/YuzuEnglish-1.0.0.apk) · [发布版本与校验文件](https://github.com/impulseeee/yuzu-english/releases/tag/v1.0.0)

Android 版适用于 Android 8.0 及以上，建议更新 Android System WebView。安装包包含课程、游戏和整套英汉词典，不需要联网加载内容。使用本机英文语音包朗读。首次录音才申请麦克风权限。学习进度保存在本应用，和网页分开。可在「我的词库」中通过 CSV 转移个人词表。卸载前请先导出。iPhone 和 iPad 可用 Safari 打开网页版并添加到主屏幕。

适合全家一起使用的中文英语学习应用。无需注册。点右上角的头像可以为不同学习者建立独立档案。首页齿轮可调整难度、每日目标、字号和语速。

- 课程按儿童、学生、成人、银龄四组主题和五个英语水平独立筛选。可选不限年龄，也可以用 10 题小测推荐起点。分级会调整课程、专项练习和游戏，年龄不决定难度。
- 90 节主题课包含 540 个词条、360 句场景对话、180 题随堂小测和解析。另有 20 个主题词包，共计 740 个带双语例句的内置词条，以及 10 篇双语故事。
- 趣味乐园有中英配对、听音寻宝、记忆翻牌、字母拼词、例句填空和句子排序。3 章共 18 关，每个档案按分级记录最高星数。也可直接选「自由玩」。
- 「我的词库」里的「英汉词典」可查英文单词、短语和 8 类考试词表。可添加单条、当前页或导入整份考试词表，收录首行释义后可自行修改。词典数据按需联网读取，独立于离线学习包。
- 在「我的新词」管理个人词条、练习听力、翻卡复习和玩游戏。个人词库没有应用设定的词条上限，实际可用量取决于浏览器存储和设备内存。支持多行粘贴、CSV 或 TXT 导入与 CSV 导出。每行依次填写英文、中文、音标、英文例句、例句翻译，前两列必填。导出只含上述五列，不含分级与学习记录。导入时可为一批词统一选择年龄和难度。
- 词条答错后当天可复习，连续答对后依次在 1、3、7、14、30 天后安排复习。课程、练习和游戏按实际互动计时。
- 口语跟读时，点「录下我的声音」才请求麦克风权限。每句最长 20 秒。录音仅供本机回放，换句后清除。也可直接跟读。

## 安装与隐私

在支持的手机或电脑浏览器中打开站点后，使用「添加到主屏幕」或「安装应用」。首次在线加载并缓存成功后，可以离线使用。发音由浏览器语音合成提供，优先选用设备上的英语语音。离线朗读需要本地英语语音包，部分浏览器可能使用在线语音服务。

学习记录和个人词库保存在当前浏览器的 localStorage 和 IndexedDB 中。使用不同设备或浏览器不会自动同步。清除站点数据会删除本机进度。应用不使用账号服务器、广告或第三方分析脚本。

## 本地开发和离线打包

使用 Node.js 24 和 npm。

```sh
npm ci
npm test
npm run dev
```

运行 `npm run build` 后，静态站点在 `dist/`。再运行 `node standalone.mjs`，即可生成包含图像、字体与课程的 `offline/柚子英语.html`。移动此文件可能会改变浏览器读取本地记录的位置。

GitHub Actions 在主分支更新时运行测试、构建并发布到 GitHub Pages。字体 Nunito 使用 SIL Open Font License，许可证见 public/Nunito-LICENSE.txt。


## 构建在线词典

词典使用 [ECDICT 固定版本](https://github.com/skywind3000/ECDICT/tree/39cfb9672c0906b63569e0453c2e6abfb9ab182a) 的英文词目、中文释义、音标和考试标签。[MIT 许可](public/ECDICT-LICENSE.txt) 随应用分发。考试标签供学习参考。词典包含专业名词等通用参考资料，未经年龄分级。

GitHub Actions 在应用构建后下载已固定版本的 ecdict.csv，检查 SHA-256，再用 Python 3 生成分片和词表。查词只请求同站静态文件，搜索词在浏览器内匹配。要在本地验证同一版本，先完成上述 npm 构建，再运行以下命令。

```sh
curl -fL https://raw.githubusercontent.com/skywind3000/ECDICT/39cfb9672c0906b63569e0453c2e6abfb9ab182a/ecdict.csv -o /tmp/yuzu-ecdict.csv
python3 scripts/dictionary.py /tmp/yuzu-ecdict.csv
python3 -m http.server --bind 127.0.0.1 --directory dist
```

## Android 构建

安装 JDK 17、Android Platform 35 和 Build Tools 35.0.1，设置 ANDROID_HOME。运行前述网页构建与词典生成步骤后，在项目根目录执行 `bash android/build.sh`。脚本编译 Android 源码、打包离线内容、校验资源，生成 `android/out/yuzu-unsigned.apk`。使用自己的签名密钥，通过 apksigner 签名后再安装。正式版更新需使用相同签名并递增版本号。签名文件与密码应单独保管。

发布后，Android 工作流在 Android 15 模拟器上下载 Release 附件，校验 SHA-256 和签名，断网安装，检查首页、游戏地图、第一关和离线词典。截图与诊断记录作为工作流产物保留七天。
