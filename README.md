# 河声 River Voices 网站部署

这是能同时运行网页、AI接口和投稿接口的完整网站源码包。
GitHub负责存放文件，在线运行服务负责提供别人能够访问的网站链接。

## 第一步：上传到GitHub

1. 新建一个仓库，例如river-voices。可以选择Private，避免公开全部源码。
2. 打开仓库的Add file → Upload files。
3. 将解压后这一层的所有文件和文件夹拖入上传区，包括src、public、server、package.json等。
4. 上传后的仓库首页应直接看到package.json，而不是把它套在“GitHub上传文件”文件夹里。
5. 点击Commit changes保存。不要直接上传ZIP压缩包，GitHub不会替你解压。

## 第二步：让网站在线运行（以Render为例）

1. 打开https://render.com，注册/登录后选择New → Web Service。
2. 连接GitHub，选择刚才的仓库。
3. 按下面填写，其余保持默认。

| 项目 | 填写内容 |
| --- | --- |
| Language / Runtime | Node |
| Branch | main，或实际上传的分支 |
| Root Directory | 留空 |
| Build Command | npm ci && npm run build |
| Start Command | npm start |

请选Web Service，不要选Static Site，也不用打开GitHub Pages。
这个项目需要运行服务端程序，才能提供AI和投稿功能。
Node版本由package.json指定为22.x，PORT由平台自动提供。

## 第三步：连接你现有的AI

在Render的Environment页面逐项增加下面的变量。

| Key | Value |
| --- | --- |
| DASHSCOPE_API_KEY | 从本机restart/.env.local复制你自己的密钥 |
| DASHSCOPE_BASE_URL | https://llm-bk3wgevc7nei8xj3.cn-beijing.maas.aliyuncs.com/compatible-mode/v1 |
| DASHSCOPE_MODEL | qwen-plus |
| DASHSCOPE_ASR_MODEL | qwen-audio-3.1-asr-flash |

密钥只填写在托管平台，不写进GitHub文件。模型调用仍使用你现有的百炼账户及其计费规则。
未填写密钥时，网页与原文检索可以使用，AI整理和语音转写不会启用。

## 第四步：让投稿可以长期保存

投稿包含文字和附件，需要在线存储，不能只依靠浏览器。
以Render为例，它的长期文件存储需要支持Persistent Disk的付费服务。费用以平台页面为准，本包不会自动开通付费服务。

1. 在服务中添加Persistent Disk，Mount Path填写/var/data。
2. 在Environment中增加RIVER_DATA_DIR，值填写/var/data/contributions。
3. 保存并重新部署。

配置完成后，公众提交的文字和附件保存在这块磁盘中。
在长期存储未配置前，网站允许浏览、检索与预览表达，提交按钮会说明服务待配置，不假装已经接收投稿。
不要只填写RIVER_DATA_DIR却不挂载真实持久磁盘。

## 第五步：得到并分享网站链接

部署成功后，Render会显示一个https://某个名称.onrender.com链接。
这才是可以发给评委或其他人的网站地址，不是GitHub仓库地址。
你自己的电脑关闭后，在线服务仍由托管平台运行。

分享前，用无痕窗口打开链接，检查首页、探索与参与。
再用一条明确标为测试的内容验证投稿保存与撤回。AI在填好密钥后实际试用一次。
正式审核与团队管理仍需人工负责，本网站不会把内容自动公开。

## 包内包含与排除

包含：三页网站源码、真实图片与采访原文、字体、服务器启动程序、AI与投稿接口、依赖锁定文件。
排除：API密钥、.env.local、node_modules、本机投稿记录、验收文件、路演文件、画册PDF及完整视频。
画册与视频位置保留既定的内部资料说明。

## 操作依据

- GitHub Upload files：https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository
- Render运行Node网站：https://render.com/docs/deploy-node-express-app
- 环境变量：https://render.com/docs/configure-environment-variables
- 长期存储：https://render.com/docs/disks
- 免费服务限制：https://render.com/docs/free

这些文件已为“GitHub存代码，再连接网站运行服务”的方式准备。包内不含任何已经部署成功的声明，也不包含托管账户。
