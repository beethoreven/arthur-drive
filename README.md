# arthur-drive

## 中文

阿舍雲（arthur-drive）把一台 Windows 電腦上的一個資料夾變成私人雲端硬碟：你自己寫的程式，在任何裝置上用金鑰把檔案存進來、讀出去（經過公開網址，裝置不必裝任何東西；或經過 Tailscale 的私人通道）；你自己用網頁管理檔案，也能用 Google 帳號把檔案或資料夾開給別人檢視或編輯，或建立「有連結就能看」的公開連結。這台電腦（以下叫 host）會睡眠、斷線、關機，所以給程式用的用戶端模組把「連不到」當成常態：寫入先存進那台裝置的本機佇列，host 醒來後自動送達；網頁放在 GitHub Pages，host 不在線上時照樣打得開，會照實說「現在不在線上」。

這個資料夾是整個專案的外層，本身不部署。底下的子系統各自獨立（各自的設定、建置與測試），之後要拆成各自的 repo 不必搬動檔案；它們的設計與細節見各自的 README。

### 子系統

| 子系統 | 資料夾 | 部署/產出 |
|---|---|---|
| 阿舍雲服務 | [`arthur-drive-host`](arthur-drive-host) | 在 host 上執行的 Python 服務，只聽 127.0.0.1：公開入口給網頁與允許從網際網路連的程式（經由 Tailscale Funnel）、私人入口給你裝了 Tailscale 的裝置上的程式（經由 `tailscale serve`）、管理入口給阿舍雲管理。打包成執行檔放進阿舍雲管理的安裝檔 |
| 阿舍雲管理 | [`arthur-drive-manager`](arthur-drive-manager) | Windows 原生 App 與它的安裝檔：登入 Windows 後把服務帶起來並看顧它，所有管理畫面都在這裡 |
| 網頁 | [`arthur-drive-web`](arthur-drive-web) | 放在 GitHub Pages 的靜態網頁：用 Google 帳號登入、瀏覽、上傳、下載、預覽；被分享的人看到「與我共用」 |
| 用戶端模組 | [`arthur-drive-client`](arthur-drive-client) | 給你的程式 `import` 的 Python 套件（只用標準函式庫），附命令列工具 |
| App | [`arthur-drive-app`](arthur-drive-app) | 阿舍雲端硬碟 App（Android、Windows、Mac，Flutter）：功能跟網頁一樣，上傳下載可以接續、在背景繼續；手機上點阿舍雲的網址直接打開 App |
| Dart 用戶端 | [`arthur-drive-dart`](arthur-drive-dart) | App 用的純 Dart 套件：登入、清單、續傳上傳與下載、傳輸佇列 |
| 操作測試 | [`arthur-drive-playwright`](arthur-drive-playwright) | 用 Playwright 在真的瀏覽器裡操作網頁、呼叫服務的公開入口；測試計畫與規格對照表的工具也在這裡。規格在 [`spec/SPEC.md`](spec/SPEC.md) |
| 網域根目錄 | [`arthur-drive.github.io`](arthur-drive.github.io) | 只放 Android App Links 的驗證檔 `/.well-known/assetlinks.json` |

掛載成磁碟機排在第四階段，還沒做。雲端硬碟的實際內容放在另一個資料夾（位置在第一次啟動時自己選），不進版控。

### 使用方式

- 每個子系統各自建置與測試，指令見各自 README 的架設 SOP。
- `arthur-drive-host` 的端對端測試會用到旁邊的 `arthur-drive-client`（`requirements-dev.txt` 裡用 `-e ../arthur-drive-client` 裝進來）；`arthur-drive-manager` 做安裝檔時會重新打包旁邊的 `arthur-drive-host`。所以這幾個資料夾要放在同一層。`arthur-drive-app` 用路徑引用旁邊的 `arthur-drive-dart`。

### 上線 SOP

這幾個子系統要拿到彼此的東西才接得起來：程式要阿舍雲管理產生的金鑰與 Tailscale 給 host 的網址（公開入口還要你在阿舍雲管理允許它從網際網路連）；網頁要知道公開入口（Funnel）的網址；服務要知道網頁的網址與 Google 用戶端 ID；Google 要登記網頁的網址。拆到各自的 README 就沒辦法照著一次做完，所以完整的步驟放在這裡。做完的樣子：

```
裝了 Tailscale 的裝置上你的程式（選擇性）
     │  https://<host 的名稱>.<tailnet>.ts.net:8443（只有你自己的裝置連得到，每個程式一把金鑰）
     ▼
host：tailscale serve ─▶ 阿舍雲服務 私人入口 127.0.0.1:47421 ─┐
                                                               ├─▶ 雲端資料夾（一般的檔案與資料夾）
host：Tailscale Funnel ─▶ 阿舍雲服務 公開入口 127.0.0.1:47422 ─┘
     ▲  https://<host 的名稱>.<tailnet>.ts.net（網際網路上任何人連得到）
     │    /api/…：程式，用金鑰（要在阿舍雲管理允許它從網際網路連）
     │    其他：網頁，用 Google 登入或連結
     │
任何裝置上你的程式（arthur_drive 模組或直接打 HTTP）
你、被分享的人 ─ 網頁 https://<帳號>.github.io/…（靜態檔，檔案內容不經過 GitHub）

阿舍雲管理（host 上，右下角）─▶ 阿舍雲服務 管理入口（127.0.0.1，每次啟動才產生的權杖）
```

#### Part A. 在 host 上裝阿舍雲管理

**1. 做安裝檔**

需要 Windows 10 或 11（64 位元），以及：

- .NET 10 SDK：`winget install Microsoft.DotNet.SDK.10`
- Python 3.12：`winget install Python.Python.3.12`
- Inno Setup 6：`winget install --id JRSoftware.InnoSetup`

先建服務的虛擬環境（給這個專案專用的一份 Python 與套件，不影響電腦上的其他程式），再做安裝檔：

```powershell
cd arthur-drive-host
py -3.12 -m venv .venv
.venv\Scripts\python -m pip install -r requirements-build.txt
cd ..\arthur-drive-manager
packaging\build_installer.bat
```

做完的安裝檔在 `arthur-drive-manager\packaging\dist\ArthurDrive-Setup-<版本>.exe`。打包過程會實際啟動服務與阿舍雲管理各一次，確認起得來（右下角會短暫出現圖示）。

**2. 安裝、選雲端資料夾**

執行安裝檔（不需要系統管理員）。「登入 Windows 時自動啟動」建議勾著：這樣電腦重開機、你登入之後雲端會自己上線。裝好後阿舍雲管理會請你選雲端資料夾，例如 `D:\ArthurDrive`：這個資料夾裡的東西就是雲端上的東西，之後直接用檔案總管放進去的檔案也算。服務自己的設定、資料庫與紀錄放在 `%LocalAppData%\ArthurDrive`，不在雲端資料夾裡。

防毒擋下時，把這兩個檔案加進例外：`%LocalAppData%\Programs\ArthurDrive\ArthurDriveManager.exe`、`%LocalAppData%\Programs\ArthurDrive\host\arthur-drive-host.exe`。

#### Part B. Tailscale

**3. 安裝 Tailscale、設定 host**

1. 在 host 上安裝 [Tailscale](https://tailscale.com/download) 並登入。其他裝置只有要走私人入口時才要裝（用同一個帳號登入）；走公開入口的程式與網頁都不用。
2. 到 [Tailscale 管理頁](https://login.tailscale.com/admin/machines)：
   - **Machines** → host 這台 → **Edit machine name**：改成不含個人資訊的名稱。啟用 HTTPS 之後，這個名稱會被公開記錄在憑證透明度紀錄裡，任何人都查得到。
   - **DNS** → 啟用 **MagicDNS**，再啟用 **HTTPS Certificates**。
   - **Machines** → host 這台 → **Disable key expiry**：不關的話，預設 180 天後這台會斷線。
   - 建議另外開「裝置核准」，Tailscale 登入用的帳號開兩步驟驗證。
3. （選擇性：有程式要走私人入口時才做）在 host 上開終端機，把 8443 埠轉到服務的私人入口：

   ```powershell
   tailscale serve --bg --https=8443 http://127.0.0.1:47421
   ```

   `--bg` 讓這個設定在重開機後仍然存在。出現權限不足的錯誤時，改在「以系統管理員身分執行」的終端機裡執行一次。47421 是私人入口的預設埠號；設定裡改過埠號（或從較早的版本升級上來）的話，改用阿舍雲管理「檢查」頁私人入口那一行提示的指令，它用的是實際的埠號。
4. 阿舍雲管理 →「檢查」：Tailscale、HTTPS 都要通過；做了第 3 步的話，私人入口也要通過。「機器名稱」那一行的 `<名稱>.<tailnet>.ts.net` 就是之後要用的網址。

另一台裝置連不進來時，先確認兩台的 Tailscale 都已登入。裝了第三方防毒軟體的話，它的防火牆可能把 Tailscale 的網路當成不信任的網路，要在防毒軟體裡把它設成信任。

#### Part C. 你的程式

程式有兩條路，選一條：

- **公開入口（建議）**：程式的裝置不必裝任何東西。要先做完第 9 步（打開公開入口），網址是 `https://<host 的名稱>.<tailnet>.ts.net`。
- **私人入口**：程式的裝置要裝 Tailscale、登入同一個帳號，host 要做第 3 步的 `tailscale serve`。網址是同一個名稱加上 `:8443`。

**4. 建立程式的金鑰，在另一台裝置上設定用戶端**

1. 阿舍雲管理 →「程式」→「新增程式…」：取個名字（例如 `diary`），它能讀寫的範圍預設是雲端資料夾裡的 `apps\diary`。金鑰只顯示這一次，先複製起來。
2. 走公開入口的話：在「程式」頁選這個程式，按「允許從網際網路連」，並設它的空間上限（一定要設）。拿到金鑰的人在任何地方都能讀寫這個資料夾，金鑰要收好；外流時按「換金鑰…」。
3. Python 的程式：裝置需要 Python 3.9 以上。把 `arthur-drive-client` 資料夾複製過去，安裝並設定（macOS／Linux 上把 `python` 換成 `python3`；走私人入口的話網址後面加 `:8443`）：

   ```powershell
   python -m pip install ./arthur-drive-client
   python -m arthur_drive --profile diary setup --url https://<host 的名稱>.<tailnet>.ts.net
   ```

   不用 Python 的程式不必裝這個模組，直接打 HTTP：每個請求帶 `Authorization: Bearer <金鑰>`，API 與 curl 範例見 [`arthur-drive-host`](arthur-drive-host) README 的「程式也能走公開入口」。模組多給的是 host 睡著時的本機佇列；直接打 HTTP 的程式要自己處理連不上的情況。

   `setup` 會要你貼上金鑰（畫面上不會顯示）。看到「連線成功：程式「diary」，根資料夾 apps/diary」就設定好了。
4. 你的 Python 程式這樣用：

   ```python
   from arthur_drive import Drive

   with Drive.from_profile("diary") as drive:
       result = drive.put("report.pdf", "2026/report.pdf")
       print(result.state, result.message)   # stored：已存妥；queued：先存在本機佇列，host 回來後送達
   ```

**5. 驗證：在線、不在線、真的睡一次**

1. 在線：另一台裝置執行 `python -m arthur_drive --profile diary put hello.txt notes/`，雲端資料夾裡要出現 `apps\diary\notes\hello.txt`。
2. 不在線：從右下角圖示選「結束」停掉雲端，另一台再 `put` 一次，要回報排進佇列與下次再試的時間。重新打開阿舍雲管理之後，另一台執行 `python -m arthur_drive --profile diary flush`，那一筆要送達。
3. 睡眠：阿舍雲管理 →「清醒時段」，把時段暫時改成十分鐘後開始的一小段（例如現在 14:00，改成 14:10–14:40）。在「以系統管理員身分執行」的終端機裡執行 `powercfg /waketimers`，要列出服務設的計時器；然後讓電腦睡眠（開始 → 電源 → 睡眠）。14:10 電腦要自己醒來並撐到 14:40，之後服務放手，電腦照 Windows 的設定再睡回去。醒來後在系統管理員的終端機執行 `powercfg /lastwake`，喚醒來源要是計時器。測完把時段改回來（預設 09:00–24:00）。

   電腦沒有醒來的話，確認 `powercfg /a` 列出的可用睡眠狀態裡有「待命 (S3)」，以及「控制台 → 電源選項 → 變更計畫設定 → 變更進階電源設定 → 睡眠 → 允許喚醒計時器」是「啟用」。關機（包括「快速啟動」的關機）不會被計時器叫醒，只有睡眠可以。

#### Part D. 網頁、Google 登入、分享

**6. 開一個只給阿舍雲用的 GitHub Pages**

同一個 `<帳號>.github.io` 底下的網站共用同一個來源，讀得到彼此存在瀏覽器裡的登入狀態，所以用一個只放阿舍雲的 GitHub 帳號或組織，不要跟其他網站共用。

1. 在那個帳號底下建一個 repo，把 `arthur-drive-web` 資料夾的內容放進去（`index.html` 在最上層）。
2. 打開 `js/config.js`，把 `API_BASE` 改成公開入口的網址：`https://<host 的名稱>.<tailnet>.ts.net`（跟私人入口同一個名稱，不帶埠號，最後不要加斜線）。
3. repo 的 **Settings → Pages**：**Source** 選 **Deploy from a branch**，分支選 `main`、資料夾 `/ (root)`，存檔。幾分鐘後頁面會顯示網址，例如 `https://<帳號>.github.io/<repo>/`；repo 名稱取成 `<帳號>.github.io` 的話網址就是 `https://<帳號>.github.io/`。

**7. 建立 Google 登入用的 OAuth 用戶端**

1. [Google Cloud 主控台](https://console.cloud.google.com/)：建一個專案 → **Google Auth Platform**（舊名「API 和服務」）。第一次會先請你設定品牌資訊（應用程式名稱、支援電子郵件）。
2. **用戶端（Clients）→ 建立用戶端**：應用程式類型選 **網頁應用程式**；**已授權的 JavaScript 來源** 填網頁的來源，只填 `https://<帳號>.github.io`（不含後面的路徑）。要在自己電腦上測網頁的話，再加 `http://localhost:8000`。不需要填重新導向 URI。
3. **目標對象（Audience）→ 發布應用程式**：還在「測試」狀態時，只有名單內的帳號能登入。阿舍雲只要基本的登入資訊（電子郵件與名字），不需要送審。
4. 複製用戶端 ID（`….apps.googleusercontent.com`）。

**8. 在阿舍雲管理裡填網頁的設定**

阿舍雲管理 →「設定」：

- 你的 Google 帳號：你自己登入網頁用的 Gmail。用這個帳號登入的人看得到、改得到全部的檔案。
- Google 用戶端 ID：第 7 步複製的。
- 網頁的網址：第 6 步的網址。服務只接受這個來源的網頁呼叫公開入口（CORS），分享與連結的網址也從它組出來。
- 另外允許的網頁來源：在自己電腦上測網頁時填 `http://localhost:8000`（一行一個），平常不用填。

改好按最下面的「儲存」。

**9. 打開公開入口（Funnel）**

在 host 的終端機執行：

```powershell
tailscale funnel --bg --https=443 http://127.0.0.1:47422
```

第一次會印出一個網址，請你到 Tailscale 管理頁同意這台使用 Funnel，同意後再執行一次。（47422 是公開入口的預設埠號；改過的話，用「檢查」頁公開入口那一行提示的指令。）接著在阿舍雲管理 →「設定」勾「開啟公開入口（網頁、分享、連結）」並儲存，再到「檢查」按「重新檢查」：公開入口與網頁設定的項目都要通過（檢查會從這台電腦經過 Tailscale 連一次公開入口；網際網路上連不連得到，要用手機的行動網路打開網頁才算確認）。

公開入口是網際網路上任何人都連得到的網址：沒登入只看得到登入按鈕，登入了但你沒開給他的人看到「沒有權限」；程式要帶金鑰，而且要在「程式」頁允許從網際網路連。要整個關掉時，在「設定」取消勾選「開啟公開入口」就好（服務對所有網頁與程式的請求回「暫時不對外開放」；走私人入口的程式不受影響）；要連 Funnel 一起拿掉，執行 `tailscale funnel --https=443 off`。

**10. 驗證**

1. 用擁有者的帳號登入網頁：看得到雲端資料夾的全部內容，上傳、下載、預覽、建資料夾、改名、移動、刪除都試一次。
2. 阿舍雲管理 →「檔案」：對一個資料夾按「分享…」，填另一個 Google 帳號、選「檢視」，複製連結傳給自己；用那個帳號登入，只看得到這個資料夾，不能上傳與刪除。改成「編輯」後可以上傳、覆蓋、刪除；被刪掉或蓋掉的舊檔進阿舍雲的垃圾桶。
3. 對一個檔案按「建立連結…」、選「公開」，用沒登入的瀏覽器（無痕視窗）打開，只能看與下載。到「連結」停用它，再打開要被拒絕。
   再對一個資料夾建立連結，權限選「編輯」、資料夾上限填小一點（例如 0.01 GB）：無痕視窗裡可以上傳與刪除；傳到超過上限時被拒絕並說明「這個資料夾的空間已滿」；到「垃圾桶」清掉刪除的檔案後又可以上傳。
4. 在「分享」收回第 2 步的分享，對方的下一個動作要被拒絕；「紀錄」裡看得到這些登入、被拒絕、上傳、刪除。
5. host 關掉雲端時打開網頁，要看到「阿舍雲現在不在線上」與平常的上線時段。手機瀏覽器也走一次第 1 步。

#### Part E. 之後怎麼用

- 你的程式照第 4 步的寫法存檔就好：host 醒著時直接送達；睡著時回 `queued`，等 host 回來後由下一次 `put`／`flush`、或一直開著的 `agent` 送出（見 [`arthur-drive-client`](arthur-drive-client) 的 README）。
- 平常的管理（空間上限、清醒時段、垃圾桶、分享、連結、紀錄）都在阿舍雲管理裡做；服務也附了同樣功能的命令列指令，見 [`arthur-drive-host`](arthur-drive-host) 的 README。
- 更新：重新做安裝檔、執行新的安裝檔，設定都會留著。網頁更新就是把新的檔案推到 GitHub Pages 的 repo（`js/config.js` 記得保留你的網址）。
- 雲端資料夾所在的硬碟沒有備援：在阿舍雲管理的「備份」頁打開備份（預設關閉），定期把改過的檔案複製到另一顆硬碟。

---

## English

arthur-drive (阿舍雲) turns a folder on one Windows PC into a private cloud drive: programs you write, on any device, store files into it and read them back with a key (through the public address, with nothing to install on the device, or over a private Tailscale channel); you manage the files from a web app yourself, and you can open files or folders to other people's Google accounts for viewing or editing, or create "anyone with the link can view" public links. This PC (the "host" from here on) sleeps, loses its connection and shuts down, so the client module for programs treats "can't reach the host" as the normal case: writes are first saved to a local queue on the device and delivered automatically once the host wakes up. The web app lives on GitHub Pages, so it still opens while the host is offline and says so plainly.

This folder is the outer shell of the project and is not deployed itself. The subsystems under it are independent (each with its own settings, build and tests), so they can later be split into separate repos without moving files; see each one's own README for its design and details.

### Subsystems

| Subsystem | Folder | Deployment / Output |
|---|---|---|
| arthur-drive service | [`arthur-drive-host`](arthur-drive-host) | A Python service running on the host, listening on 127.0.0.1 only: a public entrance for the web app and for programs allowed to connect from the internet (via Tailscale Funnel), a private entrance for programs on your devices that run Tailscale (via `tailscale serve`), and an admin entrance for the manager. Packaged as an executable inside the manager's installer |
| arthur-drive manager | [`arthur-drive-manager`](arthur-drive-manager) | A native Windows app and its installer: after you sign in to Windows it brings up the service and watches it; every management screen lives here |
| Web app | [`arthur-drive-web`](arthur-drive-web) | A static site on GitHub Pages: sign in with Google, browse, upload, download, preview; people you share with see "Shared with me" |
| Client module | [`arthur-drive-client`](arthur-drive-client) | A Python package for your programs to `import` (standard library only), with a command-line tool |
| App | [`arthur-drive-app`](arthur-drive-app) | The Arthur Drive app (Android, Windows, Mac; Flutter): what the web app does, with resumable uploads and downloads that continue in the background; tapping an arthur-drive URL on a phone opens the app |
| Dart client | [`arthur-drive-dart`](arthur-drive-dart) | The pure Dart package the app uses: sign-in, listings, resumable uploads and downloads, a transfer queue |
| End-to-end tests | [`arthur-drive-playwright`](arthur-drive-playwright) | Playwright tests that drive the web app in a real browser and call the service's public entrance, with the test plan and the requirement report tools. The specification is in [`spec/SPEC.md`](spec/SPEC.md) |
| Domain root | [`arthur-drive.github.io`](arthur-drive.github.io) | Holds only the Android App Links file `/.well-known/assetlinks.json` |

Mounting the drive as a disk is planned for phase 4 and not done yet. The actual contents of the cloud drive live in a separate folder (chosen on the first start) that is not under version control.

### Usage

- Each subsystem is built and tested on its own; the commands are in the Setup Guide of each README.
- The end-to-end tests of `arthur-drive-host` use the neighboring `arthur-drive-client` (installed through `-e ../arthur-drive-client` in `requirements-dev.txt`), and building the `arthur-drive-manager` installer repackages the neighboring `arthur-drive-host`. So these folders must sit side by side. `arthur-drive-app` refers to the neighboring `arthur-drive-dart` by path.

### Setup Guide

The subsystems need things from each other before they connect: programs need a key generated in the manager and the address Tailscale gives the host (for the public entrance, also your permission in the manager to connect from the internet); the web app needs the public entrance (Funnel) address; the service needs the web app's address and the Google client ID; Google needs the web app's address registered. Split across the individual READMEs, nobody could follow it through in one pass, so the full procedure lives here. The end result:

```
your program on a device with Tailscale (optional)
     │  https://<host name>.<tailnet>.ts.net:8443 (only your own devices can reach it; one key per program)
     ▼
host: tailscale serve ─▶ arthur-drive service private entrance 127.0.0.1:47421 ─┐
                                                                                 ├─▶ cloud folder (ordinary files and folders)
host: Tailscale Funnel ─▶ arthur-drive service public entrance 127.0.0.1:47422 ─┘
     ▲  https://<host name>.<tailnet>.ts.net (anyone on the internet can reach it)
     │    /api/…: programs, with a key (the program must be allowed to connect from the internet in the manager)
     │    everything else: the web app, with Google sign-in or a link
     │
your program on any device (arthur_drive module or plain HTTP)
you, people you share with ─ web app https://<account>.github.io/… (static files; file contents never pass through GitHub)

arthur-drive manager (on the host, in the tray) ─▶ arthur-drive service admin entrance (127.0.0.1, a token made fresh at every start)
```

#### Part A. Install the manager on the host

**1. Build the installer**

You need Windows 10 or 11 (64-bit), plus:

- .NET 10 SDK: `winget install Microsoft.DotNet.SDK.10`
- Python 3.12: `winget install Python.Python.3.12`
- Inno Setup 6: `winget install --id JRSoftware.InnoSetup`

First create the service's virtual environment (a copy of Python and packages dedicated to this project, leaving the rest of the PC alone), then build the installer:

```powershell
cd arthur-drive-host
py -3.12 -m venv .venv
.venv\Scripts\python -m pip install -r requirements-build.txt
cd ..\arthur-drive-manager
packaging\build_installer.bat
```

The installer ends up in `arthur-drive-manager\packaging\dist\ArthurDrive-Setup-<version>.exe`. The build really starts the service and the manager once each to make sure they run (an icon briefly appears in the notification area).

**2. Install and choose the cloud folder**

Run the installer (no administrator needed). Keeping "start when I sign in to Windows" ticked is recommended: after a restart, the cloud comes online by itself once you sign in. After installation the manager asks you to choose the cloud folder, e.g. `D:\ArthurDrive`: whatever is in this folder is what is in the cloud, including files you later drop in with Explorer. The service's own settings, database and logs live in `%LocalAppData%\ArthurDrive`, not in the cloud folder.

If antivirus blocks them, add these two files to its exclusions: `%LocalAppData%\Programs\ArthurDrive\ArthurDriveManager.exe` and `%LocalAppData%\Programs\ArthurDrive\host\arthur-drive-host.exe`.

#### Part B. Tailscale

**3. Install Tailscale and set up the host**

1. Install [Tailscale](https://tailscale.com/download) on the host and sign in. Other devices need it only to use the private entrance (signed in with the same account); programs using the public entrance and the web app don't.
2. In the [Tailscale admin console](https://login.tailscale.com/admin/machines):
   - **Machines** → the host → **Edit machine name**: change it to a name without personal information. Once HTTPS is enabled this name is publicly recorded in Certificate Transparency logs, where anyone can look it up.
   - **DNS** → enable **MagicDNS**, then enable **HTTPS Certificates**.
   - **Machines** → the host → **Disable key expiry**: otherwise this machine drops off after 180 days by default.
   - Turning on device approval and two-step verification for the account you sign in to Tailscale with is also recommended.
3. (Optional: only when a program will use the private entrance) Open a terminal on the host and forward port 8443 to the service's private entrance:

   ```powershell
   tailscale serve --bg --https=8443 http://127.0.0.1:47421
   ```

   `--bg` keeps the setting across restarts. If you get a permission error, run it once in a terminal opened with "Run as administrator". 47421 is the private entrance's default port; if the port was changed in the settings (or you upgraded from an earlier version), use the command suggested on the private entrance line of the manager's Checks page instead, which uses the actual port.
4. Manager → "檢查" (Checks): Tailscale and HTTPS must pass, and the private entrance too if you did step 3. The `<name>.<tailnet>.ts.net` on the machine name line is the address used from here on.

If another device cannot connect, first make sure Tailscale is signed in on both. With third-party antivirus installed, its firewall may treat the Tailscale network as untrusted; mark it trusted in the antivirus settings.

#### Part C. Your programs

Programs have two routes; pick one:

- **The public entrance (recommended)**: nothing to install on the program's device. Finish step 9 (opening the public entrance) first; the address is `https://<host name>.<tailnet>.ts.net`.
- **The private entrance**: the program's device needs Tailscale signed in to the same account, and the host needs the `tailscale serve` of step 3. The address is the same name plus `:8443`.

**4. Create a program key and set up the client on another device**

1. Manager → "程式" (Programs) → "新增程式…" (add program): give it a name (e.g. `diary`); by default it can read and write `apps\diary` inside the cloud folder. The key is shown only this once, so copy it.
2. For the public entrance: on the Programs page, select the program, press "允許從網際網路連" (allow from the internet) and set its space limit (required). Anyone holding the key can then read and write that folder from anywhere, so keep it safe; if it leaks, press "換金鑰…" (replace key).
3. Python programs: the device needs Python 3.9 or later. Copy the `arthur-drive-client` folder there, install and configure it (on macOS/Linux use `python3` instead of `python`; for the private entrance add `:8443` to the address):

   ```powershell
   python -m pip install ./arthur-drive-client
   python -m arthur_drive --profile diary setup --url https://<host name>.<tailnet>.ts.net
   ```

   Programs not written in Python don't need the module and can call HTTP directly: every request carries `Authorization: Bearer <key>`; the API and curl examples are under "Programs can use the public entrance too" in the [`arthur-drive-host`](arthur-drive-host) README. What the module adds is the local queue while the host sleeps; programs calling HTTP directly must handle an unreachable host themselves.

   `setup` asks you to paste the key (it is not shown on screen). When you see 「連線成功：程式「diary」，根資料夾 apps/diary」 (connected: program "diary", root folder apps/diary), it is set up.
4. Your Python program uses it like this:

   ```python
   from arthur_drive import Drive

   with Drive.from_profile("diary") as drive:
       result = drive.put("report.pdf", "2026/report.pdf")
       print(result.state, result.message)   # stored: saved on the host; queued: saved in the local queue, delivered when the host is back
   ```

**5. Verify: online, offline, and one real sleep**

1. Online: on the other device run `python -m arthur_drive --profile diary put hello.txt notes/`; `apps\diary\notes\hello.txt` must appear in the cloud folder.
2. Offline: choose "結束" (Exit) from the tray icon to take the cloud offline, and `put` again on the other device; it must report that the file was queued and when it will retry. Open the manager again, then run `python -m arthur_drive --profile diary flush` on the other device; the file must be delivered.
3. Sleep: Manager → "清醒時段" (Awake schedule), temporarily set a short window starting ten minutes from now (e.g. at 14:00, set 14:10–14:40). In a terminal opened with "Run as administrator", run `powercfg /waketimers`; it must list the timer the service set. Then put the PC to sleep (Start → Power → Sleep). At 14:10 the PC must wake by itself and stay awake until 14:40; after that the service lets go and the PC sleeps again per Windows' settings. After it wakes, run `powercfg /lastwake` in the administrator terminal; the wake source must be the timer. Afterwards set the window back (default 09:00–24:00).

   If the PC does not wake, check that `powercfg /a` lists "Standby (S3)" among the available sleep states, and that "Control Panel → Power Options → Change plan settings → Change advanced power settings → Sleep → Allow wake timers" is "Enable". Shutdown (including the "Fast Startup" kind) is never woken by a timer; only sleep is.

#### Part D. The web app, Google sign-in, sharing

**6. Set up a GitHub Pages site used only for arthur-drive**

Sites under the same `<account>.github.io` share one origin and can read each other's sign-in state stored in the browser, so use a GitHub account or organization that hosts nothing but arthur-drive.

1. Create a repo under that account and put the contents of the `arthur-drive-web` folder in it (`index.html` at the top level).
2. Open `js/config.js` and set `API_BASE` to the public entrance address: `https://<host name>.<tailnet>.ts.net` (the same name as the private entrance, no port, no trailing slash).
3. In the repo's **Settings → Pages**: under **Source** choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and save. After a few minutes the page shows the address, e.g. `https://<account>.github.io/<repo>/`; if the repo is named `<account>.github.io` the address is `https://<account>.github.io/`.

**7. Create the OAuth client for Google sign-in**

1. [Google Cloud console](https://console.cloud.google.com/): create a project → **Google Auth Platform** (formerly "APIs & Services"). The first time, it asks you to set up branding (app name, support email).
2. **Clients → Create client**: application type **Web application**; under **Authorized JavaScript origins** enter the web app's origin only, `https://<account>.github.io` (without the path). To test the web app on your own PC, also add `http://localhost:8000`. No redirect URI is needed.
3. **Audience → Publish app**: while it is in "Testing", only listed accounts can sign in. arthur-drive only asks for basic sign-in information (email and name), so no verification review is needed.
4. Copy the client ID (`….apps.googleusercontent.com`).

**8. Enter the web settings in the manager**

Manager → "設定" (Settings):

- "你的 Google 帳號" (your Google account): the Gmail address you sign in to the web app with. Whoever signs in with this account can see and change every file.
- "Google 用戶端 ID" (Google client ID): the one copied in step 7.
- "網頁的網址" (web app address): the address from step 6. The service only lets web pages from this origin call the public entrance (CORS), and share and link addresses are built from it.
- "另外允許的網頁來源" (additional allowed web origins): `http://localhost:8000` while testing the web app on your own PC (one per line); normally empty.

Then press "儲存" (Save) at the bottom.

**9. Open the public entrance (Funnel)**

In a terminal on the host:

```powershell
tailscale funnel --bg --https=443 http://127.0.0.1:47422
```

The first time it prints an address asking you to allow Funnel for this machine in the Tailscale admin console; after allowing it, run the command again. (47422 is the public entrance's default port; if it was changed, use the command suggested on the public entrance line of the Checks page.) Then in the manager tick "開啟公開入口（網頁、分享、連結）" (open the public entrance) under Settings and save, and on Checks press "重新檢查" (check again): the public entrance and web settings items must pass (the check connects to the public entrance once from this PC through Tailscale; whether it is reachable from the internet is only confirmed by opening the web app over a phone's mobile data).

The public entrance is reachable by anyone on the internet: without signing in they only see the sign-in button, and people you haven't shared anything with see "no permission"; programs need a key and must be allowed to connect from the internet on the Programs page. To shut it entirely, untick "開啟公開入口" under Settings (the service answers every web and program request with "temporarily closed"; programs using the private entrance are unaffected); to remove Funnel as well, run `tailscale funnel --https=443 off`.

**10. Verify**

1. Sign in to the web app with the owner's account: you see the whole cloud folder. Try uploading, downloading, previewing, creating a folder, renaming, moving and deleting once each.
2. Manager → "檔案" (Files): press "分享…" (Share) on a folder, enter another Google account, choose "檢視" (view), and send yourself the link; signed in as that account you see only this folder and cannot upload or delete. After switching it to "編輯" (edit) it can upload, overwrite and delete; deleted or overwritten old files go to the arthur-drive trash.
3. Press "建立連結…" (create link) on a file and choose "公開" (public), then open it in a browser that is not signed in (a private window): it can only view and download. Disable it under "連結" (Links); opening it again must be refused.
   Then create a link for a folder with permission "編輯" (edit) and a small folder limit (for example 0.01 GB): in the private window you can upload and delete; going over the limit is refused with "這個資料夾的空間已滿" (this folder is full); after emptying the deleted files under "垃圾桶" (Trash) uploads work again.
4. Revoke the share from step 2 under "分享" (Shares); the other account's next action must be refused. The sign-ins, refusals, uploads and deletions show up under "紀錄" (Activity log).
5. Open the web app while the host's cloud is offline: it must say 「阿舍雲現在不在線上」 (arthur-drive is offline right now) along with the usual online hours. Do step 1 once on a phone browser too.

#### Part E. Day-to-day use

- Your programs just save the way step 4 shows: delivered directly while the host is awake; while it sleeps they get `queued`, and the next `put`/`flush`, or an always-running `agent`, delivers once the host is back (see the [`arthur-drive-client`](arthur-drive-client) README).
- Everyday management (storage quota, awake schedule, trash, shares, links, activity log) happens in the manager; the service also has command-line equivalents, described in the [`arthur-drive-host`](arthur-drive-host) README.
- Upgrading: rebuild the installer and run the new one; settings are kept. Updating the web app means pushing the new files to the GitHub Pages repo (keep your address in `js/config.js`).
- The disk holding the cloud folder has no redundancy: turn on the backup on the manager's Backup page (off by default) to copy changed files to another disk on a schedule.
