# 阿舍雲 測試計畫（2.1.0）

從 [`SPEC.md`](SPEC.md) 逐條寫出來的。**預期結果只看規格**，不看程式現在怎麼做。規格有改，先改規格，再改這份，最後才改測試。

## 測試怎麼跑

- 範圍是網頁（`arthur-drive-web`）和服務的 API（`arthur-drive-host`）。App 和阿舍雲管理不在這裡測，在對照總表標「已有」或「實機」。
- 服務從原始碼啟動。每個案例都用全新的暫存設定資料夾和暫存的雲端資料夾，埠由系統隨機挑，測完就刪掉。
- 網頁用原本的檔案，在本機提供。服務的位址在測試這邊換成本機的，原本的檔案不動。
- Google 登入換成假的，帳號都是 `@example.com` 的假帳號。
- 瀏覽器連到本機以外的請求一律擋下；有擋到就算失敗。
- 分享、連結、停用帳號這些準備，用服務的管理入口做，跟阿舍雲管理用的是同一套。

## 1. 第一批：Playwright 案例

### 登入
| 編號 | 步驟 | 預期結果 |
|---|---|---|
| WEB-1 | 沒登入時打開網頁；再直接向服務要清單 | 看到登入畫面和說明，沒有任何檔名；直接要清單回 401 |
| AUTH-1 | 用擁有者的帳號登入，再打開一個資料夾 | 看到雲端資料夾的清單。Google 的憑證只出現在登入那一個請求，之後的請求帶的都是阿舍雲發的憑證 |
| AUTH-2 | 登入後重新整理；再整個關掉，用同一份瀏覽器資料重新打開 | 兩次都直接看到清單，沒有出現登入畫面，也沒有載入 Google 登入 |
| AUTH-4 | 登入後，從管理入口作廢這個帳號的登入，再在網頁建立資料夾「旅行」 | 跳出重新登入；登入同一個帳號後，「旅行」自動建好，而且只有一個 |
| AUTH-6 | 跟 AUTH-4 一樣，但換成另一個可以編輯的帳號重新登入 | 「旅行」沒有建立；畫面換成新帳號看得到的東西，沒有留下原本帳號的清單 |
| AUTH-7 | 登出，拿原本的憑證再問服務；重新登入後停掉服務，再登出一次 | 兩次登出後，瀏覽器裡都沒有憑證，畫面上也沒有原本的清單和帳號；第一次的憑證再用會回 401 |

### 隱私
| 編號 | 步驟 | 預期結果 |
|---|---|---|
| AUTH-16 | 登入後瀏覽、搜尋、預覽、上傳、下載各做一次，記下瀏覽器送出的每一個網址 | 沒有任何網址含有登入憑證 |
| LOG-6 | 跟 AUTH-16 同一段操作，另外記下送給網頁網站的請求、cookie 和連到的網站 | 網頁網站只收到拿靜態檔的請求，沒有檔名和檔案內容；沒有 cookie；除了阿舍雲和 Google 登入，沒有連到別的網站 |
| LOG-7 | 跟 AUTH-16 同一段操作，加上用程式的金鑰上傳一次，再讀服務的紀錄檔 | 沒有登入憑證、金鑰、下載票 |
| LINK-14 | 打開不公開連結，登入、瀏覽、預覽、下載，記下所有請求 | 送給網頁網站的請求裡沒有連結的隨機碼；送給服務的請求，網址裡也沒有 |
| PUB-2 | 不帶任何憑證，對公開入口的每一個 API 各送一次。API 的清單從執行中的服務取得，之後新增的也會測到 | 只有服務狀態、登入、登出不用憑證；拿著有效的連結或下載票的照常；其他一律 401，回應裡沒有任何檔名 |
| SHARE-5 | 用可以編輯「家/文件」的帳號，試著碰「家/私人」：直接指定、用 ..、換空間編號、搜尋、項目網址、縮圖、預覽、打包、下載票、上傳、搬過去 | 每一種都被拒絕或找不到，跟問一個不存在的東西時的回應一樣；任何回應裡都沒有上層資料夾的名稱 |

### 分享與連結
| 編號 | 步驟 | 預期結果 |
|---|---|---|
| WEB-2 | 有兩筆分享（一筆檢視、一筆編輯）的帳號登入；擁有者也登入一次 | 兩個人的最上面一層都叫「阿舍雲端硬碟」；被分享的人看到那兩筆，各自寫著權限 |
| WEB-3 | 只有一筆分享的帳號登入，再從路徑點「阿舍雲端硬碟」 | 登入後直接在那個項目裡；點回去後停在清單，不會又自動打開 |
| URL-1 | 擁有者對「家/文件/2026」按「複製網址」；可以檢視「家/文件」的帳號打開它 | 打開同一個資料夾，路徑從自己看得到的「文件」開始，看不到「家」；沒有上傳、改名、刪除 |
| URL-2 | 沒登入的瀏覽器打開 URL-1 的網址，再登入 | 先看到登入畫面；登入後直接打開那個資料夾 |
| LINK-2 | 沒登入的瀏覽器打開公開連結，看清單、預覽、下載；再拿這條連結直接向服務上傳、建資料夾、改名、移動、刪除 | 看得到，下載的內容一樣，畫面上沒有編輯的動作；直接送的五種全部被拒絕，資料夾的內容不變 |
| LINK-3 | 沒登入的瀏覽器打開不公開連結 | 服務回 401 login_required；畫面要求登入，沒有任何檔名 |
| LINK-4 | 看 LINK-3 的登入畫面 | 寫明任何 Google 帳號都能登入、擁有者看得到誰打開過、登入後只看得到這個連結裡的東西 |
| LINK-5 | 沒有被分享任何東西的帳號，從不公開連結登入；再打開網頁的首頁 | 看得到連結裡的東西；首頁沒有任何項目，向服務要別的位置也被拒絕 |

### 上傳
| 編號 | 步驟 | 預期結果 |
|---|---|---|
| UP-1 | 用「上傳檔案」選檔、用「上傳資料夾」選資料夾、把檔案和資料夾拖進清單 | 全部存進雲端資料夾，內容跟原本的一模一樣，子資料夾的結構不變 |
| UP-3 | 可以編輯的帳號上傳一個程式檔（.exe），再上傳一個超過單檔上限的檔案 | 兩個都沒有送出內容；畫面寫出服務給的原因；資料夾裡沒有多東西 |
| UP-4 | 上傳同名的檔案，先選「略過」；再傳一次選「覆蓋」；最後一次傳三個同名的，第一個就勾「之後同名的檔案都這樣處理」 | 還沒選之前和選「略過」時，原本的內容都不變；選「覆蓋」後是新的內容；勾了之後不再問第二次 |
| FILE-4 | UP-4 選「覆蓋」之後，看垃圾桶並救回 | 垃圾桶裡有舊的版本，救回來的內容跟原本一樣 |
| UP-11 | 上傳完，不按重新整理 | 新的檔案自己出現在清單上 |

### 下載與預覽
| 編號 | 步驟 | 預期結果 |
|---|---|---|
| DOWN-3 | 勾選一個檔案按「下載」；再勾選一個檔案和一個資料夾按「下載」；只能檢視的帳號也做一次 | 只有一個檔案時直接下載，內容一樣；選好幾個時看得到打包的進度，得到一個 zip；只能檢視的人也可以 |
| DOWN-4 | 在「相片」裡從選單下載資料夾「2026」；只勾選「2026」下載；勾選兩個下載；擁有者在最上層勾選兩個下載 | 檔名依序是 2026.zip、2026.zip、相片.zip、阿舍雲.zip；畫面上說的檔名都跟存下來的一樣 |
| DOWN-8 | 用系統的解壓縮程式打開 DOWN-3 的 zip | 資料夾結構、空資料夾、中文檔名都在，每個檔案的內容都一樣 |
| DOWN-9 | 對規格列出的每一種副檔名各要一次預覽；在網頁打開圖片、文字、音訊、影片各一個；再打開一個 .docx | 每一種都拿得到內容；圖片和文字顯示出來，音訊和影片可以播放；.docx 請使用者下載 |

### 整理檔案
| 編號 | 步驟 | 預期結果 |
|---|---|---|
| ORG-1 | 按「新資料夾」，依序填「CON」「a/b」「名稱.」，最後填「旅行」；再對「海邊.png」按「改名」 | 前三個在對話框裡說明原因，沒有送出；「旅行」建好；改名時預先選好的是「海邊」，不含 .png，改完內容不變 |
| ORG-2 | 對資料夾「2026」按「移到…」，先選目前的資料夾和「2026」自己裡面，再選「封存」 | 前兩個不能選；最後搬進「封存」，原本的位置沒有了，裡面的內容不變 |
| ORG-3 | 對一個檔案按「刪除」，先取消，再確認 | 對話框寫明會進垃圾桶、誰救得回來；取消時檔案還在；確認後清單上沒有了 |
| FILE-5 | 刪除一個檔案和一個有內容的資料夾，看垃圾桶並救回 | 兩個都在垃圾桶，救回來的內容跟原本一樣 |
| ORG-4 | 用勾選框、Ctrl／⌘＋點、Shift＋點、全選各選一次，每次按 Esc 取消；再打過濾的字、按全選、按「刪除」 | 每次選到的項目都對；按 Esc 後都沒選；過濾後看不到的不在選取裡，也不會被刪掉 |
| ORG-5 | 一次刪三個，其中一個是另一筆分享的起點，會被拒絕；另外一次在刪第二個時斷線 | 看得到進度；第一次另外兩個刪掉，最後說明哪一個沒刪成；第二次停下來，還沒刪的都還在 |

### 搜尋
| 編號 | 步驟 | 預期結果 |
|---|---|---|
| SEARCH-2 | 在搜尋框打字後按 Enter，三層資料夾裡都有符合的；再準備 205 個符合的檔案搜尋一次 | 三層的都找得到，寫出所在位置，淺的先列；第二次列出 200 筆，並說明只列出前 200 筆 |

### 不在線上
| 編號 | 步驟 | 預期結果 |
|---|---|---|
| OFF-1 | 服務停掉時打開網頁 | 網頁打得開，不是瀏覽器的錯誤頁 |
| OFF-2 | 登入過的瀏覽器，在服務收到請求卻不回應時打開網頁 | 6 秒後顯示「阿舍雲現在不在線上」、接下來的上線時段（最多 4 段）和上次連上的時間 |
| OFF-3 | 看著清單時服務停掉，按「重新整理」 | 清單還在，頂端多一條橫幅說明 |
| OFF-6 | 接著 OFF-3，把服務重新打開，不按任何東西 | 橫幅自己消失，還在原本的資料夾 |

### 紀錄與說明文字
| 編號 | 步驟 | 預期結果 |
|---|---|---|
| LOG-8 | 對同一個檔案要一次預覽，再依序只查詢資訊（HEAD）、帶著相同的版本（304）、要求超出範圍（416）；用下載票要求超出範圍也試一次 | 活動紀錄裡只有真的送出內容的那一次 |
| LOG-9 | 打開隱私權政策 | 寫明登入閒置 90 天失效、最長 180 天，中文和英文都有 |
| WEB-20 | 打開下載頁 | 有 Android、Windows、Mac 安裝檔的連結和安裝警告的處理方式；寫明 App 有新版時會自己下載安裝檔，驗證過才打開 |

## 2. 對照總表

規格的每一條都要列。最後一欄只能是：第一批、第二批、已有、人看、實機。`tools/test_report.mjs` 靠這個格式讀，不要改欄位；規格文字裡不要用 `|`。

### 雲端資料夾與檔案存放
| 編號 | 規格 | 用什麼確認 |
|---|---|---|
| FILE-1 | 雲端資料夾裡的東西就是雲端上的東西：直接用檔案總管放進去、改名、搬動、刪除，重新整理後就是那個樣子，不需要匯入或同步。 | 已有 |
| FILE-2 | 上傳的內容全部收到、大小與 SHA-256 都核對過之後，才出現在正式位置。中斷或檢查碼不符時，正式位置不會出現半個檔案，原本的檔案不變。 | 已有 |
| FILE-3 | 檢查碼不符回 422 `checksum_mismatch`。 | 已有 |
| FILE-4 | 覆蓋檔案時，舊的版本進阿舍雲的垃圾桶。 | 第一批 |
| FILE-5 | 刪除檔案或資料夾一律進阿舍雲的垃圾桶，不直接永久刪除。 | 第一批 |
| FILE-6 | 上傳跟現有檔案完全相同的內容（有帶檢查碼）時，檔案不變動，也不多一份垃圾。 | 已有 |
| FILE-7 | 有人正在下載某個檔案時，照樣可以覆蓋或刪除它；下載的人拿到的仍是原本完整的內容。 | 已有 |
| FILE-8 | 名稱照 Windows 的規則檢查，不合規則回 400 `bad_path`：`.` 與 `..`、絕對路徑、反斜線、`< > : " ｜ ? *`、控制字元、結尾是句點或空白、Windows 保留名稱（例如 `CON`、`NUL.txt`）、連續的斜線、每段超過 255 個字元。 | 已有 |
| FILE-9 | 服務自己用的資料夾 `.arthur-drive` 在任何入口都看不到、讀不到、寫不到。 | 已有 |
| FILE-10 | 不跟著捷徑連結（symlink、junction）走，也不列出它們。 | 已有 |
| FILE-11 | 改名、移動時，目的地已經有同名的項目就拒絕（409），不會蓋掉。資料夾不能搬進它自己裡面。 | 已有 |
| FILE-12 | 建立已經存在的資料夾不算錯誤，回應說明它本來就在。 | 已有 |
| FILE-13 | 清單的每一項有名稱、類型名稱、修改時間；檔案另外有大小。類型名稱跟 Windows 檔案總管「類型」欄的字相同；資料夾是「資料夾」，沒有副檔名的是「檔案」。 | 已有 |

### 空間上限
| 編號 | 規格 | 用什麼確認 |
|---|---|---|
| QUOTA-1 | 空間上限在 100 到 1000 GB 之間，預設 500 GB；範圍外的值被拒絕。 | 已有 |
| QUOTA-2 | 用量包含所有檔案、資料夾、垃圾桶，以及正在上傳而預留的空間。每個檔案與資料夾至少算 4 KB。 | 已有 |
| QUOTA-3 | 會超過上限的上傳，在收下內容之前就被拒絕（507 `quota_exceeded`）。 | 已有 |
| QUOTA-4 | host 的硬碟剩餘空間會低於「至少保留」（1 到 1000 GB，預設 20 GB）時，拒絕上傳（507 `disk_full`）。 | 已有 |
| QUOTA-5 | 直接用檔案總管放進來的檔案不受上限阻擋。超過上限時不會自動刪除任何東西，只是之後的上傳被拒絕。 | 已有 |
| QUOTA-6 | 上限可以調到比目前用量低，效果同 QUOTA-5。 | 已有 |
| QUOTA-7 | 服務啟動、每個清醒時段開始、按「重新計算」時，重新掃描整個雲端資料夾的用量。 | 已有 |
| QUOTA-8 | 擁有者以外的人上傳的單一檔案有大小上限（1 MB 到 100 GB，預設 1 GB），超過回 413 `too_large`；擁有者不受限。 | 已有 |

### 垃圾桶與救回
| 編號 | 規格 | 用什麼確認 |
|---|---|---|
| TRASH-1 | 垃圾桶預設不自動清除；可以設保留天數（0 到 3650，0 是不自動清），過期的才自動永久刪除。 | 已有 |
| TRASH-2 | 只有擁有者能在阿舍雲管理看垃圾桶、救回、永久刪除與清空。 | 已有 |
| TRASH-3 | 在檔案總管刪掉、進了 Windows 資源回收筒的項目，服務另外複製一份進阿舍雲的垃圾桶；資源回收筒裡的那一份不動。 | 已有 |
| TRASH-4 | Shift+Delete、服務沒在執行時刪的、或硬碟空間不夠時，不留複本。 | 已有 |
| TRASH-5 | 救回時，原本的上層資料夾不在就自動重建。 | 已有 |
| TRASH-6 | 原位置已經有同名的項目時，不蓋掉它：先回報並建議新名稱（例如「報告 (救回).docx」），同意後用新名稱救回。 | 已有 |
| TRASH-7 | 救回會讓原本的分享或連結一起恢復時，先問要不要恢復；選「否」時它們維持停用。 | 已有 |
| TRASH-8 | 刪掉之後在同一個位置放了另一份同名檔案，舊的分享、連結與網址不會套用到新的那一份。 | 已有 |
| TRASH-9 | 內容已經清掉的項目救不回來，要說明原因（410 `gone`）。 | 已有 |
| TRASH-10 | 可以從活動紀錄的「刪除」或「覆蓋」那一筆直接救回。 | 已有 |

### 登入與身分
| 編號 | 規格 | 用什麼確認 |
|---|---|---|
| AUTH-1 | 用 Google 帳號登入。Google 的憑證只在登入當下驗一次，換成阿舍雲自己的登入憑證，之後的請求都用它。 | 第一批 |
| AUTH-2 | 登入後重新整理、關掉分頁或 App 再打開，都還是登入狀態，不需要重新登入。 | 第一批 |
| AUTH-3 | 登入憑證閒置 90 天過期，每用一次重新起算；不論多常用，發出 180 天後一定過期。 | 已有 |
| AUTH-4 | 憑證失效時回 401，用戶端請使用者重新登入，成功後自動把原本的請求再送一次。 | 第一批 |
| AUTH-5 | 同時有好幾個請求遇到 401，只請使用者登入一次。 | 第二批 |
| AUTH-6 | 重新登入時換成另一個帳號，原本的請求不用新帳號送出，畫面整個重新開始。 | 第一批 |
| AUTH-7 | 登出會清掉這台裝置上的憑證，並通知服務作廢；連不到服務時，這台裝置上照樣登出。 | 第一批 |
| AUTH-8 | 「登出所有裝置」作廢這個帳號的每一個登入，包括目前這一個。服務沒有確認成功時，維持登入並說明原因。 | 第二批 |
| AUTH-9 | 不是擁有者、也沒有被分享任何東西的帳號登入，回 403 `no_access`，不發憑證（從不公開連結登入的例外，見 LINK-5）。 | 已有 |
| AUTH-10 | 偽造、過期、不是發給阿舍雲的 Google 憑證一律被拒絕（401）。 | 已有 |
| AUTH-11 | 被停用的帳號不能登入；已經登入的裝置，下一個請求就被拒絕。 | 已有 |
| AUTH-12 | 記住每個信箱第一次登入時的 Google 帳號；同一個信箱換成另一個 Google 帳號時拒絕登入，直到擁有者在人員頁重設。 | 已有 |
| AUTH-13 | 更換擁有者的信箱時，新舊兩個信箱的登入全部作廢。 | 已有 |
| AUTH-14 | 服務接受網頁的 Google 用戶端 ID，以及設定裡最多 10 個 App 用的用戶端 ID。 | 已有 |
| AUTH-15 | 還沒設定 Google 登入時，登入畫面說明要請擁有者設定。 | 第二批 |
| AUTH-16 | 登入憑證不出現在任何網址裡。 | 第一批 |

### 權限與分享
| 編號 | 規格 | 用什麼確認 |
|---|---|---|
| SHARE-1 | 擁有者可以讀寫全部檔案；只有擁有者能管理分享、連結、人員與垃圾桶。 | 已有 |
| SHARE-2 | 分享的對象是一個檔案或資料夾，不能分享整個雲端資料夾。權限有檢視與編輯。 | 已有 |
| SHARE-3 | 檢視可以列清單、搜尋、看資料夾資訊、預覽、下載；上傳、建資料夾、改名、移動、刪除回 403。 | 已有 |
| SHARE-4 | 編輯另外可以上傳、覆蓋、建資料夾、改名、移動、刪除，範圍只在那一筆分享裡面。 | 已有 |
| SHARE-5 | 被分享的人看不到分享範圍以外的任何東西，包括上層資料夾的名稱。 | 第一批 |
| SHARE-6 | 權限往下繼承。同一個人有好幾筆分享涵蓋同一個位置時，取最高的。 | 已有 |
| SHARE-7 | 擁有者以外的人不能刪除、改名、搬走任何一筆分享或連結的起點本身（403 `share_root`），換大小寫寫法也一樣。 | 已有 |
| SHARE-8 | 收回分享或改變權限，對方的下一個請求就生效。 | 已有 |
| SHARE-9 | 上傳途中權限被收回、帳號被停用或登出，內容收完後不存進去。 | 已有 |
| SHARE-10 | 同一個項目、同一個權限是一筆分享，成員共用一條網址；收回其中一個人不影響其他人，移除最後一個人就是收回整筆。 | 已有 |
| SHARE-11 | 一次可以加好幾個信箱（半形逗號分隔）。送出前先列出會加入、會改權限、格式不對、重複、已經在裡面的；送出時整批成功或整批不寫。 | 已有 |
| SHARE-12 | 可以編輯的分享可以設資料夾上限（10 MB 到 1000 GB），成員共用；預設不設。檢視的分享不能設。 | 已有 |
| SHARE-13 | 項目改名或搬動（經過阿舍雲或在檔案總管），分享、連結與項目網址都跟著走。 | 已有 |
| SHARE-14 | 項目不見了或被換成另一個時，分享與連結自動停用，不會套用到後來新建的同名項目上。 | 已有 |
| SHARE-15 | 擁有者以外的人不能上傳捷徑、程式、指令檔、帶巨集的 Office 檔、磁碟映像這類檔案，也不能把檔案改名成這些種類（415 `blocked_type`）；擁有者可以。 | 已有 |
| SHARE-16 | 擁有者以外的人經過網際網路放進來的檔案，在 Windows 上帶「從網路來的」標記。磁碟不支援時照樣存檔。 | 已有 |

### 連結
| 編號 | 規格 | 用什麼確認 |
|---|---|---|
| LINK-1 | 連結分公開與不公開兩種，對象是一個檔案或資料夾，不能是整個雲端資料夾。 | 已有 |
| LINK-2 | 公開連結：有連結就能看，不用登入，一定只能檢視與下載。 | 第一批 |
| LINK-3 | 不公開連結：要有連結，而且用任何一個 Google 帳號登入。沒登入時回 401 `login_required`。 | 第一批 |
| LINK-4 | 不公開的登入畫面寫明：任何 Google 帳號都能登入、擁有者看得到誰打開過、登入後只看得到這個連結裡的東西。 | 第一批 |
| LINK-5 | 沒有被分享任何東西的帳號，從不公開連結可以登入，登入後只看得到那條連結。 | 第一批 |
| LINK-6 | 不公開的資料夾連結可以設成編輯，能做的事跟可以編輯的被分享的人一樣；這時一定要設資料夾上限（10 MB 到 1000 GB，預設 1 GB）。檔案的連結不能設成編輯。 | 已有 |
| LINK-7 | 資料夾上限算進資料夾裡現在的東西，加上從那裡刪掉、還在垃圾桶的。超過回 507 `folder_full`。 | 已有 |
| LINK-8 | 同一個位置被好幾條可以編輯的連結或設了上限的分享涵蓋時，每一個上限都要守住。 | 已有 |
| LINK-9 | 連結預設 30 天到期，可以改成 1 到 3650 天或不會到期。 | 已有 |
| LINK-10 | 停用、到期、猜的連結都回 404 `link_invalid`，不說明是哪一種。 | 已有 |
| LINK-11 | 停用連結或改權限，下一個請求就生效。 | 已有 |
| LINK-12 | 被分享的人經由連結進來時，取分享與連結兩者較高的權限；連結的資料夾上限仍然要守。擁有者不受上限限制。 | 已有 |
| LINK-13 | 不公開連結每次被打開都記下是哪個帳號，擁有者看得到「誰打開過」（90 天內）。 | 已有 |
| LINK-14 | 連結的隨機碼只放在網址的 `#` 後面，不送到 GitHub。資料庫裡不存明文。 | 第一批 |

### 項目網址
| 編號 | 規格 | 用什麼確認 |
|---|---|---|
| URL-1 | 每個檔案與資料夾有一個固定的網址 `#item=<代號>`，誰複製都一樣，打開時照每個人自己的權限算。 | 第一批 |
| URL-2 | 打開時要登入；還沒登入的先登入，登入後打開那個項目。 | 第一批 |
| URL-3 | 不存在、不見了、在垃圾桶、沒有權限，一律是同一句「找不到這個項目，或你目前登入的帳號沒有權限」（404 `item_not_found`）。 | 第二批 |
| URL-4 | 刪掉的項目從垃圾桶救回原位後，原本的網址又能用。 | 已有 |
| URL-5 | 舊的分享網址 `#space=s<編號>` 照樣能用；不是那一筆成員、但看得到那個位置的人，從自己的空間打開。 | 第二批 |
| URL-6 | 網址裡的 `..` 或格式不對的代號不會讓網頁把請求送到別的 API。 | 已有 |

### 網頁：瀏覽
| 編號 | 規格 | 用什麼確認 |
|---|---|---|
| WEB-1 | 登入前顯示登入畫面與說明。前端的畫面只是外觀，沒登入的請求服務一律不給資料。 | 第一批 |
| WEB-2 | 最上面一層的名稱一律是「阿舍雲端硬碟」。被分享的人在這一層看到分享給他的項目與權限。 | 第一批 |
| WEB-3 | 只被分享一個項目的人，登入後直接打開那個項目；從路徑點回「阿舍雲端硬碟」時停在清單。App 不同，見 APP-19。 | 第一批 |
| WEB-4 | 資料夾畫面有路徑列、搜尋框、清單；可以編輯的人另外有「上傳」與「新資料夾」。不是擁有者時，上方寫明可以做什麼，有資料夾上限的寫出上限與已用。 | 第二批 |
| WEB-5 | 清單欄位是名稱、類型、修改時間、大小。點標題排序，再點一次反過來；換欄時名稱與類型從 A 到 Z，時間與大小從新的、大的開始。 | 第二批 |
| WEB-6 | 資料夾一律排在檔案前面，名稱裡的數字照數值排（2 在 10 前面）。 | 已有 |
| WEB-7 | 排序方式、清單或大圖示的選擇記在瀏覽器裡，重新打開還在。 | 第二批 |
| WEB-8 | 大圖示模式下，圖片顯示縮圖，做不出縮圖的顯示類型圖示；只載入捲到看得到的，同時最多 4 張。 | 第二批 |
| WEB-9 | 登入的人打開任何位置，網址列都換成那個位置的 `#item=`，不多一筆上一頁的紀錄。 | 第二批 |
| WEB-10 | 每一項的 ⋮ 選單與按右鍵的選單相同。Shift＋右鍵是瀏覽器原本的選單。 | 已有 |
| WEB-11 | 選單照權限列出：資料夾有打開、下載、資料夾資訊；檔案有預覽、下載；登入的人（不經由連結）有複製網址；可以編輯的人有改名、移到…、刪除。 | 第二批 |
| WEB-12 | 快速切換資料夾時，較慢的舊回應不會蓋掉後來打開的位置。 | 第二批 |
| WEB-13 | 離開分頁超過一分鐘再回來，自動重新整理目前的資料夾。閒著時不送任何請求。 | 第二批 |
| WEB-14 | 空的資料夾寫「這個資料夾是空的」。 | 第二批 |
| WEB-15 | 檔名與資料夾名稱只當文字顯示，不會被當成網頁的一部分。 | 已有 |
| WEB-16 | 別的分頁登入或登出時，這個分頁跟著更新；經由連結打開的分頁不受影響。 | 第二批 |
| WEB-17 | 頂端顯示登入的帳號；選單有「登出」與「登出所有裝置」。經由連結時，頂端顯示公開或不公開，以及到期的時間。 | 第二批 |
| WEB-18 | 手機瀏覽器可以用同樣的功能；放不下的欄位（類型、時間、大小）寫在名稱下面。 | 第二批 |
| WEB-19 | 頁尾有下載 App 與隱私權政策的連結；登入後頂端也有「下載APP版」。 | 第二批 |
| WEB-20 | 下載頁有 Android、Windows、Mac 安裝檔的連結與安裝警告的處理方式，並寫明 App 有新版時會自己下載安裝檔，驗證過才打開。 | 第一批 |

### 網頁：搜尋與資料夾資訊
| 編號 | 規格 | 用什麼確認 |
|---|---|---|
| SEARCH-1 | 在搜尋框打字，只過濾目前這一層；不分大小寫，組合字的不同寫法（NFC、NFD）視為相同。 | 已有 |
| SEARCH-2 | 按 Enter 往所有子資料夾找，結果寫出所在位置，淺的先列，最多 200 筆；超過時說明只列出前 200 筆。 | 第一批 |
| SEARCH-3 | 被分享的人在最上層搜尋時，每一筆分享都找；其中幾筆失敗時，照樣列出其他結果並說明哪幾筆沒找成。 | 第二批 |
| SEARCH-4 | 搜尋不會找到分享範圍以外的東西，結果的路徑也不透露範圍外的名稱。 | 已有 |
| SEARCH-5 | 搜尋的文字超過 200 個字元回 400。 | 第二批 |
| SEARCH-6 | 「清除搜尋」回到原本的清單。Ctrl／⌘＋F 跳到搜尋框。 | 第二批 |
| SEARCH-7 | 資料夾資訊顯示名稱、位置、總大小（含精確的位元組數）、所有層的資料夾數與檔案數、修改時間。算超過 60 秒時寫「至少…」。 | 第二批 |

### 網頁：上傳
| 編號 | 規格 | 用什麼確認 |
|---|---|---|
| UP-1 | 可以選檔案、選資料夾，或把檔案與資料夾拖進清單。 | 第一批 |
| UP-2 | 拖進來的空資料夾也會建立；用「上傳資料夾」選的，瀏覽器不列出空的資料夾，所以不會建。 | 第二批 |
| UP-3 | 每個檔案先問服務能不能收，被拒絕的不送出內容，並顯示服務給的原因。 | 第一批 |
| UP-4 | 同名的檔案先問要「略過」或「覆蓋」；還有其他等著的檔案時，可以勾「之後同名的檔案都這樣處理」。沒有同意就不會覆蓋。 | 第一批 |
| UP-5 | 一次傳一個檔案，右下角顯示每個檔案的狀態與進度；可以個別取消、重試，或全部重試。 | 第二批 |
| UP-6 | 可以重試的失敗：連不到、卡住、5xx、401、408、429。其他 4xx 不給重試。 | 第二批 |
| UP-7 | 60 秒沒有進度就當成卡住。 | 第二批 |
| UP-8 | 上傳途中關掉分頁，瀏覽器先問。 | 第二批 |
| UP-9 | 上傳途中登出，先問；同意後取消還沒傳完的，並登出。 | 第二批 |
| UP-10 | 排好之後換了帳號或連結，剩下的不用新的身分送出。 | 已有 |
| UP-11 | 檔案傳完後，正在看的資料夾自動更新。 | 第一批 |
| UP-12 | 上傳一整個資料夾，活動紀錄只記一筆。 | 第二批 |
| UP-13 | 沒有上傳權限的地方，拖進檔案不會上傳，瀏覽器也不會離開網頁去打開它。 | 第二批 |
| UP-14 | 單一檔案的畫面，可以編輯的人能「上傳新版本」：先確認，檔名維持原本的，舊的進垃圾桶。 | 第二批 |

### 網頁：下載與預覽
| 編號 | 規格 | 用什麼確認 |
|---|---|---|
| DOWN-1 | 下載先換一張票：60 秒內有效、只能用一次、只能下載那一個檔案。用過或過期回 404 `ticket_invalid`。 | 已有 |
| DOWN-2 | 發票之後登出、權限被收回、連結停用，票也跟著失效。 | 已有 |
| DOWN-3 | 選好幾個項目或資料夾時，服務打包成一個 zip 再下載，顯示進度。只選一個檔案時直接下載。每個看得到的人都能用。 | 第一批 |
| DOWN-4 | 只下載一個資料夾時（從選單，或只勾選它），zip 的檔名是那個資料夾的名稱；一次選好幾個時是所在資料夾的名稱，在擁有者的最上層是「阿舍雲」。畫面上說的檔名跟實際的一樣。 | 第一批 |
| DOWN-5 | 打包有大小上限（壓縮前 1 到 100 GB，預設 2 GB），超過時說明上限與這次選的大小（413 `archive_too_large`）。超過十萬個檔案或 15 秒內算不完也拒絕。 | 已有 |
| DOWN-6 | 同一個人同時只能打包一份。做好之後 1 小時內沒下載就刪除，要重新打包。 | 已有 |
| DOWN-7 | 打包好的 zip 只能拿一次；下載中斷時要重新打包。 | 第二批 |
| DOWN-8 | zip 裡保留資料夾結構、空資料夾與中文檔名。 | 第一批 |
| DOWN-9 | 可以預覽的種類：圖片（png、jpg、jpeg、gif、webp、bmp、avif）、文字（txt、md、csv、log、json）、PDF、音訊（mp3、m4a、wav、ogg、flac）、影片（mp4、webm）。其他種類請使用者下載。 | 第一批 |
| DOWN-10 | 預覽的大小上限：圖片 50 MB、文字 2 MB、PDF 100 MB、音訊 100 MB、影片 200 MB，超過請使用者下載。 | 已有 |
| DOWN-11 | HTML 與 SVG 不能預覽，只能下載。檔案的類型由服務照副檔名決定。 | 已有 |
| DOWN-12 | 文字預覽認得 UTF-8、UTF-16 與 Big5。 | 已有 |
| DOWN-13 | 預覽中可以用按鈕或左右方向鍵切換同一個資料夾的檔案，Esc 關閉；切換後，前一個檔案的載入結果不會蓋上來。 | 第二批 |
| DOWN-14 | 預覽 30 秒沒有收到資料就停止並說明。 | 第二批 |
| DOWN-15 | iPhone、iPad 上的圖片與影片（300 MB 以內）下載後，可以交給系統的分享選單存進相簿。 | 實機 |
| DOWN-16 | 下載的回應一律強制存檔，並帶 `nosniff` 與 `Content-Security-Policy: sandbox`。 | 已有 |
| DOWN-17 | 下載支援從中斷的地方接續（Range），檔案中途換掉時重新給整份。 | 已有 |

### 網頁：整理檔案
| 編號 | 規格 | 用什麼確認 |
|---|---|---|
| ORG-1 | 建資料夾與改名時，名稱不合規則就在對話框裡說明，不送出。改名時預先選好檔名，不含副檔名。 | 第一批 |
| ORG-2 | 移動用資料夾選擇器選目的地；目前所在的資料夾、資料夾自己裡面不能選。只能在同一個空間裡移動。 | 第一批 |
| ORG-3 | 刪除前先確認，說明會進垃圾桶、誰救得回來。 | 第一批 |
| ORG-4 | 可以用勾選框、Ctrl／⌘＋點、Shift＋點、全選選好幾個；Esc 取消選取。改了過濾的字之後，看不到的項目不留在選取裡。 | 第一批 |
| ORG-5 | 一次刪好幾個時顯示進度；有失敗的不中斷，最後一起說明。連不上、登入失效或換了身分時停下來，剩下的不刪。 | 第一批 |
| ORG-6 | 只能檢視的人可以勾選並下載，沒有刪除。 | 第二批 |

### 網頁：不在線上
| 編號 | 規格 | 用什麼確認 |
|---|---|---|
| OFF-1 | 網頁放在 GitHub Pages，host 不在線上時照樣打得開。 | 第一批 |
| OFF-2 | 第一次連線 6 秒內沒有回應，顯示「阿舍雲現在不在線上」、接下來的上線時段（最多 4 段）與上次連上的時間。 | 第一批 |
| OFF-3 | 已經顯示著清單時斷線，清單留著，只在頂端加一條橫幅。 | 第一批 |
| OFF-4 | 自動再試的間隔是 15 秒、30 秒、1 分、2 分，之後每 5 分鐘；下一個上線時段開始後 45 秒試一次。也可以按「現在重試」。 | 已有 |
| OFF-5 | 分頁在背景時不試，回到前景或網路恢復時馬上試。 | 第二批 |
| OFF-6 | 連回來之後自動回到原本的位置。 | 第一批 |
| OFF-7 | 服務有回應但拒絕時，顯示對應的說明，不當成離線：公開入口關閉、網頁來源沒登記、連結失效、沒有權限、太忙（約幾秒後自動再試）。 | 第二批 |

### App（Android、Windows、Mac）
| 編號 | 規格 | 用什麼確認 |
|---|---|---|
| APP-1 | 瀏覽、搜尋、上傳、下載、預覽、新增資料夾、改名、移動、刪除、打開公開與不公開連結，權限規則跟網頁相同。 | 實機 |
| APP-2 | 登入存在系統的安全儲存區（Android Keystore、Windows DPAPI、Mac 鑰匙圈），關掉再打開還是登入狀態。 | 實機 |
| APP-3 | Windows 與 Mac 用系統瀏覽器登入，等待中隨時可以取消。 | 實機 |
| APP-4 | 上傳與下載進傳輸佇列，一次做一件。App 關掉再打開後接著做。 | 已有 |
| APP-5 | 斷線後，上傳與下載都從斷的地方接續。 | 實機 |
| APP-6 | 連不上時工作留在佇列，30 秒起每次加倍、最多 1 小時再試；知道上線時段時，下一個時段開始後 45 秒試一次。 | 已有 |
| APP-7 | 服務拒絕的工作標成失敗並寫出原因，不自動再試。 | 實機 |
| APP-8 | 換了帳號之後，原本帳號的工作停著等那個帳號登入，不用新帳號送出。登入失效只停同一個身分的工作。 | 已有 |
| APP-9 | Android 傳輸時切到背景會繼續，通知列顯示正在傳幾個檔案。從最近使用的清單滑掉時停止，下次打開接著傳。 | 實機 |
| APP-10 | Windows、Mac 關掉視窗時 App 繼續傳輸，要從系統匣（Windows）或選單（Mac）結束。 | 實機 |
| APP-11 | 上傳同名的檔案先問略過或覆蓋；一整批都問完才開始排。 | 實機 |
| APP-12 | Windows 與 Mac 可以上傳整個資料夾；Android 只能選檔案。 | 實機 |
| APP-13 | 可以一次下載好幾個項目，資料夾保留結構；本機已經有同名的，最上層加「 (2)」。 | 實機 |
| APP-14 | 下載位置：Android 是「下載／阿舍雲」、Mac 是「下載項目」，都不能更改；Windows 預設是「下載」，可以更改，一次下載好幾個時先問存到哪裡。 | 實機 |
| APP-15 | Android 不直接打開下載好的安裝檔，並說明要去哪裡打開。 | 已有 |
| APP-16 | 可以預覽圖片、文字、PDF，播放音訊；影片只能下載。 | 實機 |
| APP-17 | Android 上點阿舍雲的網址，裝了 App 就在 App 裡打開那個位置，沒裝就開瀏覽器。 | 實機 |
| APP-18 | 打開的項目網址是檔案時，App 打開它所在的資料夾。 | 實機 |
| APP-19 | 被分享的人登入後一律先看到「阿舍雲端硬碟」的清單，只有一個項目時也一樣。網頁不同，見 WEB-3。 | 實機 |
| APP-20 | 有新版時提示。App 自己下載安裝檔，SHA-256 跟公布的相符才打開；不符就刪掉檔案、不打開，並提供網站的下載頁。 | 實機 |
| APP-21 | 只接受這個專案 GitHub Release 的下載網址；公布的資訊沒有 SHA-256 時，交給瀏覽器下載。 | 已有 |
| APP-22 | 版本低於擁有者設的最低版本時，整頁顯示「需要更新」，不能返回；傳輸停下來但不算失敗。 | 已有 |
| APP-23 | 停在「需要更新」時，回到前景與每 5 分鐘再問一次；最低版本降下來後自動恢復，傳輸接著做。 | 已有 |
| APP-24 | 傳大檔時等不到回應，說「回應太慢」，不說不在線上。 | 已有 |
| APP-25 | 斷線時建的資料夾，重新連上後自動補建。 | 已有 |
| APP-26 | 支援 Android 7、Windows 10（64 位元）、macOS 12 以上；Mac 版在 Intel 與 Apple 晶片都能用。 | 實機 |
| APP-27 | 文字預覽認得 UTF-8、UTF-16 與 Big5，跟網頁一樣。 | 實機 |
| APP-28 | 在 App 裡不能預覽的項目（例如影片），任何畫面都不顯示「預覽」。 | 實機 |
| APP-29 | 經由連結打開時，可以複製連結底下那個位置的網址；網頁沒有這個動作。 | 實機 |

### 公開入口的防護
| 編號 | 規格 | 用什麼確認 |
|---|---|---|
| PUB-1 | 公開入口的總開關預設關閉。關閉時網頁與程式的每個請求都回 503 `public_disabled`；私人入口不受影響。 | 已有 |
| PUB-2 | 不用登入就能用的只有：查詢服務狀態、登入、登出、有效的連結、有效的下載票。其他請求沒帶有效的登入一律 401。 | 第一批 |
| PUB-3 | 公開入口上沒有任何管理功能的路由。 | 已有 |
| PUB-4 | 只接受登記過的網頁來源，其他來源回 403 `origin_not_allowed`。 | 已有 |
| PUB-5 | 被拒絕的上傳不收下內容。 | 已有 |
| PUB-6 | 每分鐘的請求上限，超過回 429 並說多久後再試：沒登入的每個訪客位址 120、合計 600；登入每個位址 30、每個帳號 10、合計 600；登入後每個帳號 1200；每條連結 600；每把程式金鑰 1200。擁有者登入後不受限。 | 已有 |
| PUB-7 | 擁有者以外的請求同時最多處理 26 個，其中很花時間的最多 20 個；超過立刻回 503 `busy`。別人用滿時，擁有者照樣能用。 | 已有 |
| PUB-8 | 送內容而沒有事先說長度的請求回 411 `length_required`。 | 已有 |
| PUB-9 | 錯誤一律是 JSON，有錯誤代碼與中文說明。 | 第二批 |
| PUB-10 | 縮圖只有做得出來的圖片才有，長邊 320 像素；其他回 415 `no_thumbnail`。權限跟預覽相同。 | 已有 |
| PUB-11 | 版本低於最低版本的 App 回 426 `app_too_old` 與最低版本；查詢服務狀態不擋，網頁不受影響。 | 已有 |

### 可以接續的上傳（API）
| 編號 | 規格 | 用什麼確認 |
|---|---|---|
| RES-1 | 開上傳時要給位置、大小與 SHA-256，檢查跟一般上傳相同，並先預留空間。 | 已有 |
| RES-2 | 可以問已經收到哪裡，從那裡接著送；位置對不上回 409 `offset_mismatch` 並說明正確的位置。 | 已有 |
| RES-3 | 斷線、服務重新啟動之後都能接著送。 | 已有 |
| RES-4 | 只有開這個上傳的同一個身分能接著送或取消；權限被收回後不能再送。 | 已有 |
| RES-5 | 取消後刪掉收到的部分，放掉預留的空間。 | 已有 |
| RES-6 | 7 天沒有再送的自動清除；一個位元組都沒送過的 24 小時後清除。 | 已有 |
| RES-7 | 每個人同時最多 50 個（429 `too_many_uploads`）。擁有者以外的人，還沒傳完的合計最多是單檔上限的 2 倍（429 `pending_too_large`）。 | 已有 |

### 給程式用的 API
| 編號 | 規格 | 用什麼確認 |
|---|---|---|
| PROG-1 | 每個程式一把金鑰、一個根資料夾（預設 `apps/<名稱>`），只碰得到根資料夾裡面。 | 已有 |
| PROG-2 | 金鑰只在建立或更換時顯示一次，服務不存明文。沒有金鑰或金鑰無效回 401。 | 已有 |
| PROG-3 | 停用、更換金鑰或刪除程式後，下一個請求就被拒絕。刪除程式不會刪除它存過的檔案。 | 已有 |
| PROG-4 | 可以列清單、查資訊與檢查碼、上傳、下載（含接續）、刪除，以及查詢上線時段與用量。 | 已有 |
| PROG-5 | 上傳一定要帶內容的 SHA-256 與長度。同一個位置再上傳就是覆蓋，舊的進垃圾桶。 | 已有 |
| PROG-6 | 程式預設只能走私人入口；擁有者允許之後才能從網際網路連，否則回 403 `public_not_allowed`。 | 已有 |
| PROG-7 | 允許從網際網路連的程式一定要設空間上限；超過回 507 `folder_full`。升級前就允許的照樣能用，阿舍雲管理標出它沒有上限。 | 已有 |
| PROG-8 | 瀏覽器裡的網頁不能呼叫程式的 API（帶 `Origin` 的請求回 403）。 | 已有 |

### Python 用戶端模組
| 編號 | 規格 | 用什麼確認 |
|---|---|---|
| CLI-1 | 寫入（存檔、刪除）先存進本機佇列才送。存檔回來之後，原本的檔案可以放心修改或刪除，內容不會因為任何一方當掉而遺失。 | 已有 |
| CLI-2 | host 不在線上時寫入不丟例外，回「排隊中」與原因、下一個上線時段、再試的時間。host 回來後自動照順序送達。 | 已有 |
| CLI-3 | 讀取時 host 不在線上會說明原因；還在排隊的寫入讀得到。 | 已有 |
| CLI-4 | 被拒絕的寫入留在佇列等人處理，不擋後面的；之後同一個位置有更新的寫入送到了，舊的不再送。 | 已有 |
| CLI-5 | 佇列滿了（預設 5 GB）時拒絕新的寫入，不丟掉舊的。 | 已有 |
| CLI-6 | 連線最多等 5 秒；傳輸中 30 秒沒有進度就放棄，留在佇列。 | 已有 |
| CLI-7 | 下載的目的地不會出現半個檔案；中斷時從斷點接續。 | 已有 |
| CLI-8 | 好幾個行程可以共用一個佇列，同時只有一個在送。 | 已有 |
| CLI-9 | 金鑰被拒絕時停止送出，換了金鑰就馬上再試。 | 已有 |
| CLI-10 | 只接受 https 的網址；連到這台電腦自己時可以用 http。 | 已有 |

### 清醒時段
| 編號 | 規格 | 用什麼確認 |
|---|---|---|
| AWAKE-1 | 預設每天 09:00–24:00；可以設好幾段、可以跨過午夜，也可以不設。 | 已有 |
| AWAKE-2 | 時段內 host 不自動睡眠，螢幕照常關閉；時段外照 Windows 的設定。 | 實機 |
| AWAKE-3 | 時段開始時把睡眠中的電腦叫醒。關機狀態叫不醒。 | 實機 |
| AWAKE-4 | 有傳輸時撐到傳完再加 60 秒，連續最多 2 小時。 | 已有 |
| AWAKE-5 | 可以手動「保持清醒到幾點」或「現在可以睡了」。 | 已有 |
| AWAKE-6 | 電腦不支援用計時器叫醒時，畫面上要提醒。 | 實機 |
| AWAKE-7 | 雲端資料夾的備份進行中也不睡眠：一直有進度就一直撐，10 分鐘沒有進度才放手。 | 已有 |

### 備份
| 編號 | 規格 | 用什麼確認 |
|---|---|---|
| BACKUP-1 | 雲端資料夾的備份預設關閉；開啟時一定要有備份位置，週期 1 到 168 小時，預設 1 小時。 | 已有 |
| BACKUP-2 | 只複製改過的檔案；沒有改動的那一輪不做事。可以按「立即備份」。 | 已有 |
| BACKUP-3 | 雲端上刪掉的檔案，備份裡留著；改過的檔案直接覆蓋，不留舊版本。 | 已有 |
| BACKUP-4 | 備份位置不能跟雲端資料夾或設定資料夾重疊；在同一個磁碟代號上時提醒。 | 已有 |
| BACKUP-5 | 讀不到的檔案列出來並在下一輪再試；備份位置不見了或空間不夠時停下來並說明原因。 | 已有 |
| BACKUP-6 | 設定、分享、連結、人員、程式有變動時自動備份資料庫；每天另存一份，留 7 天。 | 已有 |
| BACKUP-7 | 資料庫被清空時，阿舍雲管理提供從備份還原；空的資料庫不會蓋掉好的備份。 | 已有 |
| BACKUP-8 | 還原後所有人都要重新登入，並提示還開著的分享與連結、還能用的人員與程式。 | 已有 |

### 活動紀錄與隱私
| 編號 | 規格 | 用什麼確認 |
|---|---|---|
| LOG-1 | 記錄上傳、刪除、建資料夾、改名、移動、救回、清除、下載、預覽、登入、連結被打開、被拒絕的請求，以及每一個管理上的變更。 | 已有 |
| LOG-2 | 留 90 天，最多一百萬筆。只有擁有者看得到。 | 第二批 |
| LOG-3 | 檔案總管的改動也記錄；存檔軟體的暫存檔動作合成一筆「修改」。服務沒在看的期間，記一筆說明那段沒有記到。 | 已有 |
| LOG-4 | 同一個人重複打開連結、預覽、下載同一個檔案，10 分鐘內併成一筆並記次數。 | 已有 |
| LOG-5 | 從 App 來的操作標出 App 與作業系統。 | 已有 |
| LOG-6 | 檔案內容與檔名不經過 GitHub。網頁不用 cookie，沒有分析或追蹤工具。 | 第一批 |
| LOG-7 | 服務紀錄不寫登入憑證、金鑰、下載票；慢請求只記路由的樣式，不記實際路徑。 | 第一批 |
| LOG-8 | 下載與預覽只在真的送出內容時才記。只查詢檔案資訊（HEAD）、內容沒變（304）、要求的範圍不對（416）都不記；網頁、App 與程式的 API 都一樣。 | 第一批 |
| LOG-9 | 隱私權政策寫明登入憑證閒置 90 天失效，而且最長 180 天。 | 第一批 |

### 阿舍雲管理與管理入口
| 編號 | 規格 | 用什麼確認 |
|---|---|---|
| MGR-1 | 登入 Windows 後自動啟動（可以關），縮在右下角並啟動服務；關掉視窗雲端照常在線上，從右下角圖示選「結束」才停。 | 實機 |
| MGR-2 | 服務意外結束時，依序等 2、5、15、30、60 秒重新啟動；還是失敗就停下來並顯示原因。 | 已有 |
| MGR-3 | 阿舍雲管理結束或被強制結束時，服務跟著結束。 | 實機 |
| MGR-4 | 同一份設定只能有一個服務、一個阿舍雲管理在執行；第二次打開時叫出原本的視窗。 | 實機 |
| MGR-5 | 頁面有總覽、檔案、分享、人員、連結、程式、清醒時段、垃圾桶、備份、紀錄、設定、檢查；第一次啟動先選雲端資料夾。 | 實機 |
| MGR-6 | 每個清單都可以點標題排序，空值一律在最後；選的排序在執行期間記得。 | 已有 |
| MGR-7 | 檔案頁可以從檔案總管拖檔案與資料夾進來；有同名的先問覆蓋、略過或取消。 | 已有 |
| MGR-8 | 打開就會執行、是捷徑或帶得了腳本的檔案，不直接打開，改在檔案總管裡選好它並說明。 | 已有 |
| MGR-9 | 管理入口只接受這台電腦上帶有權杖的請求；權杖每次啟動重新產生。來自瀏覽器網頁的請求一律拒絕，帶對權杖也一樣。 | 已有 |
| MGR-10 | 一次改好幾項設定時，有一項不對就全部不改。需要重新啟動服務才生效的要標出來。 | 已有 |
| MGR-11 | 停用、刪除、收回、更換金鑰、清空垃圾桶這類動作先確認，並說明後果。 | 實機 |
| MGR-12 | 檢查頁檢查 Tailscale、HTTPS、兩個入口與網頁設定，不通過的寫出怎麼處理。 | 已有 |
| MGR-13 | 安裝不需要系統管理員。更新保留設定；解除安裝先問要不要刪除設定（預設否），雲端資料夾裡的檔案一律不刪。 | 實機 |
| MGR-14 | 擁有者可以替每個人設顯示名稱；各頁的顯示順序是擁有者設的名稱、Google 的名稱、信箱。 | 已有 |

## 3. 規格不清楚的地方

| 規格 | 問題 | 決定 |
|---|---|---|
| DOWN-9 | 測試用的瀏覽器沒有 PDF 檢視器，看不到 PDF 的畫面 | 只確認服務給對的內容；PDF 的畫面由人看一次 |
| WEB-18 | 沒有寫哪些功能、多小的畫面 | 屬於第二批，寫的時候再決定。建議用 375×812 的畫面，測登入、瀏覽、上傳、下載、刪除 |

## 4. 已有的測試

標「已有」的規格由哪些測試涵蓋。`檔名::名稱` 是服務的 pytest（`tests/test_檔名.py` 或 `tests/e2e/` 裡的 `test_名稱`），`client/` 開頭的是 Python 用戶端模組。「網頁」是 `arthur-drive-web/tests/run.js`，「App」「Dart」「管理」是各自子系統的測試；「管理」只能在 Windows 執行。

| 規格 | 測試 | 沒涵蓋到的 |
|---|---|---|
| FILE-1 | `end_to_end::files_put_into_the_folder_directly_are_in_the_cloud`、`storage::files_placed_directly_are_visible_and_counted_after_scan` |  |
| FILE-2 | `storage::disconnect_midway_leaves_no_trace`、`storage::checksum_mismatch_stores_nothing`、`end_to_end::service_killed_mid_upload` |  |
| FILE-3 | `api_program::upload_checksum_mismatch` |  |
| FILE-6 | `storage::same_content_is_unchanged` |  |
| FILE-7 | `storage::overwrite_while_reader_is_open`（只在 Windows）、`storage::delete_while_reader_is_open`（只在 Windows） |  |
| FILE-8 | `paths::segment_rejects`、`paths::split_path_rejects`、`api_program::bad_paths_are_rejected` |  |
| FILE-9 | `paths::resolve_refuses_internal_dir`、`storage::list_dir_hides_internal_and_unaddressable_names`、`api_program::whole_drive_app_cannot_reach_internal_dir` |  |
| FILE-10 | `paths::resolve_refuses_symlink`、`paths::resolve_refuses_junction`（只在 Windows） |  |
| FILE-11 | `storage::rename_and_move_refuse_taken_names_and_loops` |  |
| FILE-12 | `storage::mkdir` |  |
| FILE-13 | `filetypes::listings_carry_the_type_name`、`filetypes::folders_files_without_extension_and_dotfiles`、`filetypes::windows_gives_a_real_type_name`（只在 Windows） |  |
| QUOTA-1 | `rules::quota_accepts`、`rules::quota_rejects` |  |
| QUOTA-2 | `storage::quota_counts_uploads_in_progress`、`storage::usage_report_with_trash`、`editable_links::empty_files_and_folders_use_up_the_quota` |  |
| QUOTA-3 | `api_program::upload_over_quota_is_rejected_before_reading` |  |
| QUOTA-4 | `storage::disk_nearly_full_is_rejected` |  |
| QUOTA-5 | `storage::over_quota_is_flagged_and_nothing_is_removed` |  |
| QUOTA-6 | `storage::over_quota_is_flagged_and_nothing_is_removed`、`rules::space_already_over_quota_rejects_everything` |  |
| QUOTA-7 | `awake::window_start_triggers_maintenance_once`、`end_to_end::files_put_into_the_folder_directly_are_in_the_cloud`、`cli::trash_and_usage` |  |
| QUOTA-8 | `api_web::upload_check_answers_every_refusal_before_any_bytes_are_sent` |  |
| TRASH-1 | `storage::trash_is_kept_forever_by_default`、`storage::trash_purges_after_retention` |  |
| TRASH-2 | `web_entrance::public_entrance_has_web_and_keyed_program_routes_but_no_admin`、`api_admin::trash_purge_and_empty` |  |
| TRASH-3 | `recycle::explorer_delete_is_copied_into_the_trash_and_the_recycle_bin_is_left_alone`、`recycle::really_recycled_file_is_copied_into_the_trash`（只在 Windows） |  |
| TRASH-4 | `recycle::nothing_in_the_recycle_bin_means_no_copy`、`recycle::not_enough_disk_space_means_no_copy` |  |
| TRASH-5 | `recycle::explorer_delete_is_copied_into_the_trash_and_the_recycle_bin_is_left_alone` |  |
| TRASH-6 | `recycle::same_name_already_there_asks_to_restore_under_a_new_name` |  |
| TRASH-7 | `api_admin::restoring_a_shared_folder_asks_before_its_shares_come_back`、`api_admin::declining_access_takes_effect_only_when_the_restore_succeeds` |  |
| TRASH-8 | `api_admin::a_file_share_does_not_come_back_on_another_file`、`follow::old_item_link_does_not_open_a_new_file_put_in_the_same_place` |  |
| TRASH-9 | `recycle::purged_items_say_so_and_other_ids_are_refused` |  |
| TRASH-10 | `recycle::restore_from_the_activity_log` |  |
| AUTH-3 | `sessions::sliding_expiry`、`sessions::tokens_expire_after_180_days_however_often_used` |  |
| AUTH-9 | `api_web::login_rejections` |  |
| AUTH-10 | `auth_google::rejected_credentials`、`auth_google::signed_by_someone_else` |  |
| AUTH-11 | `api_web::disabled_account_cannot_log_in_or_keep_using_its_session` |  |
| AUTH-12 | `api_web::an_address_taken_over_by_another_google_account_cannot_sign_in` |  |
| AUTH-13 | `api_web::changing_the_owner_signs_out_both_addresses` |  |
| AUTH-14 | `resumable::app_client_ids_are_accepted_audiences` | 最多 10 個的限制沒有測到 |
| SHARE-1 | `api_web::owner_browses_uploads_downloads_and_deletes`、`api_web::owner_organizes`、`web_entrance::public_entrance_has_web_and_keyed_program_routes_but_no_admin` |  |
| SHARE-2 | `api_admin::shares` |  |
| SHARE-3 | `api_web::viewer_sees_only_the_share`、`api_web::viewer_cannot_organize` |  |
| SHARE-4 | `api_web::editor_uploads_overwrites_and_deletes`、`api_web::editor_organizes_inside_the_share` |  |
| SHARE-6 | `api_web::highest_role_wins_when_shares_overlap` |  |
| SHARE-7 | `api_web::overlapping_share_root_cannot_be_deleted_renamed_or_moved`、`api_web::share_root_is_protected_whatever_the_letter_case` |  |
| SHARE-8 | `api_web::revoking_a_share_takes_effect_on_the_next_request` |  |
| SHARE-9 | `api_web::upload_is_not_saved_if_access_ends_while_sending` |  |
| SHARE-10 | `share_groups::same_item_and_role_is_one_share_with_one_url`、`share_groups::members_share_the_space_and_each_can_be_revoked`、`share_groups::removing_the_last_member_removes_the_share` |  |
| SHARE-11 | `share_groups::batch_format_duplicates_and_existing_members`、`share_groups::a_failing_batch_writes_nothing` |  |
| SHARE-12 | `api_web::share_quota_limits_editors_and_can_be_removed`、`api_web::share_quota_only_for_editable_shares` |  |
| SHARE-13 | `access::shares_follow_renames_and_moves_through_the_service`、`follow::share_follows_a_folder_renamed_in_explorer`（只在 Windows） |  |
| SHARE-14 | `access::folder_must_be_the_same_folder`、`api_admin::share_on_a_replaced_folder_is_disabled_until_reapplied` | `access::folder_must_be_the_same_folder` 靠 Windows 的檔案編號，在 Mac 上會失敗 |
| SHARE-15 | `api_web::editor_cannot_touch_the_start_of_the_share_or_sneak_in_blocked_types`、`rules::files_that_run_when_opened_are_only_for_the_owner` |  |
| SHARE-16 | `api_web::only_files_other_people_send_over_the_internet_are_marked`、`storage::a_disk_without_marks_still_stores_the_file`、`storage::files_from_the_internet_carry_the_windows_mark`（只在 Windows） |  |
| LINK-1 | `api_admin::links`、`link_access::public_link_needs_no_login_and_can_never_write` |  |
| LINK-6 | `editable_links::editable_link_needs_a_folder_and_a_quota`、`link_access::signed_in_editor_link_writes_within_its_folder_quota` |  |
| LINK-7 | `editable_links::folder_quota_counts_the_folder_and_its_trash` |  |
| LINK-8 | `editable_links::a_link_inside_another_link_is_held_to_both_quotas`、`nested_quota::inner_share_still_has_to_respect_the_outer_shares_quota` |  |
| LINK-9 | `api_admin::links` |  |
| LINK-10 | `api_web::disabled_expired_and_guessed_links` |  |
| LINK-11 | `editable_links::changing_a_link_to_view_only_takes_effect_on_the_next_request` |  |
| LINK-12 | `link_access::a_friend_coming_through_a_link_gets_the_higher_role`、`nested_quota::link_quota_applies_even_when_a_share_gives_a_higher_role`、`editable_links::owner_and_viewer_links_are_not_limited_by_folder_quota` |  |
| LINK-13 | `link_access::every_open_is_recorded_with_who_and_first_login_separately` |  |
| LINK-14 | `editable_links::link_codes_are_not_stored_in_plain_text` | 這裡測的是資料庫裡不存明文；真的加密只在 Windows |
| URL-4 | `follow::item_link_works_again_when_its_own_file_is_restored` |  |
| URL-6 | 網頁「spaceUrl：路徑裡的「..」不會讓瀏覽器把請求收到別的端點」、網頁「網址代號：#item=<代號>」 |  |
| WEB-6 | 網頁「sortEntries：資料夾在前，名稱裡的數字照數值排，不分大小寫」、網頁「sortEntries：反過來排時資料夾仍在前面」 |  |
| WEB-10 | 網頁「右鍵：在一列上按右鍵打開跟 ⋮ 一樣的選單，開在滑鼠的位置；Shift＋右鍵照樣是瀏覽器的選單」 |  |
| WEB-15 | 網頁「h：別人取的名稱只當文字，不會變成網頁元素」 |  |
| SEARCH-1 | 網頁「filterEntries：不分大小寫，NFC 與 NFD 都對得上，空白的條件不過濾」 |  |
| SEARCH-4 | `api_web::search_stays_inside_the_share_and_answers_relative_paths` |  |
| UP-10 | 網頁「上傳：排好的檔案送到一半換了身分（另一條連結），剩下的不送出、也不能用新的身分重試」 |  |
| DOWN-1 | `limits::ticket_is_single_use`、`limits::ticket_expires`、`api_web::tickets_are_only_for_files` |  |
| DOWN-2 | `api_web::a_ticket_stops_working_once_its_session_is_revoked`、`api_web::revoking_a_share_takes_effect_on_the_next_request`、`api_web::disabled_expired_and_guessed_links` |  |
| DOWN-5 | `archives::too_large_is_refused_before_anything_happens`、`archives::too_many_files_are_refused_and_the_next_try_works`、`archives::walking_the_folders_has_a_time_limit`、網頁「批次下載太大：說出上限與這次選的大小」 |  |
| DOWN-6 | `archives::one_archive_at_a_time_per_person`、`archives::unclaimed_archive_expires_and_tmp_cleanup_keeps_active_ones` |  |
| DOWN-10 | `api_web::previews` |  |
| DOWN-11 | `api_web::previews`、`api_web::uploaded_html_is_only_ever_downloaded`、`rules::preview_types_come_from_the_table` |  |
| DOWN-12 | 網頁「decodeText：UTF-8（含 BOM）、Big5、UTF-16 LE/BE」 |  |
| DOWN-16 | `api_web::uploaded_html_is_only_ever_downloaded`、`api_program::download_full_and_headers` |  |
| DOWN-17 | `api_program::download_range_and_if_range` |  |
| OFF-4 | 網頁「nextDelay：沒有時段時照 15 秒、30 秒、1 分、2 分、之後每 5 分鐘」、網頁「nextDelay：下一個時段比退避的時間早開始時，開始後 45 秒試一次」 |  |
| APP-4 | Dart「上傳資料夾的批次帶到開上傳的請求，也存進佇列檔（version 3），重開後還在」、Dart「佇列：上傳與下載排隊完成，連不上時等待」 | 真的關掉 App 再打開，要用實機看 |
| APP-6 | Dart「重試間隔加倍、有上限、尊重 Retry-After」、Dart「連不上時照清醒時段決定下一次再試」 |  |
| APP-8 | Dart「登出後換別的帳號登入：原本帳號的工作停著等，不會用新帳號送；原本的帳號回來才繼續」、Dart「A 帳號的工作被回 401：B 帳號與公開連結的工作照跑，A 的其他工作一起等；A 重新登入後繼續」 |  |
| APP-15 | App「Android 不直接打開安裝檔，並說明要去哪裡打開」 |  |
| APP-21 | App「自動更新只接受我們 GitHub Release 的下載網址」、App「沒有 sha256（舊的網頁）：照舊交給瀏覽器」 |  |
| APP-22 | App「「需要更新」的畫面按返回鍵關不掉」、Dart「服務說 App 太舊（426）：工作不算失敗、留在佇列，佇列停下來」 |  |
| APP-23 | App「停在「需要更新」的畫面：每 5 分鐘自己問一次」、App「擁有者把最低版本降下來：再問一次就離開「需要更新」，重新連線」、Dart「426 之後服務把最低版本降下來：resumeAfterUpdate 後佇列接著傳」 |  |
| APP-24 | App「傳輸中等不到回應：橫幅說回應太慢」 |  |
| APP-25 | App「斷線時建的資料夾，按「重試」重新連上就自動補建，畫面上出現」 |  |
| PUB-1 | `api_web::public_switch_off_answers_every_request_the_same`、`public_programs::public_switch_off_closes_programs_too`、`public_programs::private_entrance_ignores_the_public_switch` |  |
| PUB-3 | `web_entrance::public_entrance_has_web_and_keyed_program_routes_but_no_admin` |  |
| PUB-4 | `api_web::only_registered_web_pages_can_read_responses` |  |
| PUB-5 | `web_entrance::anonymous_upload_is_refused_before_the_body_arrives`、`api_web::upload_without_login_is_refused_before_the_body_is_read` |  |
| PUB-6 | `ip_limit::each_visitor_has_its_own_limit`、`api_web::anonymous_requests_share_one_rate_limit`、`api_web::logins_have_their_own_rate_limit`、`api_web::each_account_has_its_own_login_and_request_limit`、`editable_links::each_link_has_its_own_request_limit`、`public_programs::each_key_has_a_request_limit_on_the_public_entrance` |  |
| PUB-7 | `request_limits::slow_requests_from_a_link_leave_room_for_everyone_else` |  |
| PUB-8 | `request_limits::a_body_without_a_length_is_refused_before_it_is_read` |  |
| PUB-10 | `thumbnails::thumbnail_is_small_webp_with_cache_headers`、`thumbnails::no_thumbnail_for_broken_or_non_images`、`thumbnails::thumbnails_follow_permissions` |  |
| PUB-11 | `app_version::old_app_gets_426_but_ping_and_web_pages_do_not` |  |
| RES-1 | `resumable::requires_sha256_and_respects_existing_files`、`resumable::space_is_reserved_from_the_start` |  |
| RES-2 | `resumable::upload_in_pieces_then_commit`、`resumable::wrong_offset_says_where_to_resume` |  |
| RES-3 | `resumable::disconnect_keeps_what_arrived`、`resumable::survives_restart_and_expires` |  |
| RES-4 | `resumable::only_the_starter_can_continue_and_revoking_stops_it` |  |
| RES-5 | `resumable::cancel_releases` |  |
| RES-6 | `resumable::survives_restart_and_expires`、`resumable::uploads_that_never_received_anything_expire_after_a_day` |  |
| RES-7 | `editable_links::resumable_limit_per_person_holds_when_opened_at_once`、`resumable::others_cannot_reserve_space_by_opening_uploads_they_never_send` |  |
| PROG-1 | `authz::scope_keeps_program_inside_its_root`、`public_programs::allowed_program_reads_and_writes_only_its_own_folder` |  |
| PROG-2 | `authz::create_returns_key_once_and_stores_only_hash`、`api_program::requests_without_key_are_rejected` |  |
| PROG-3 | `api_program::disabled_app_is_rejected_on_next_request`、`authz::rotate_key`、`authz::remove` |  |
| PROG-4 | `api_program::hello`、`api_program::entries`、`api_program::download_full_and_headers`、`api_program::delete` |  |
| PROG-5 | `api_program::upload_create_replace_unchanged`、`api_program::upload_requires_checksum_header`、`api_program::upload_requires_content_length` |  |
| PROG-6 | `public_programs::program_must_be_allowed_before_it_can_use_the_public_entrance` |  |
| PROG-7 | `public_programs::a_program_stops_at_its_own_limit`、`public_programs::programs_already_allowed_keep_working_after_the_upgrade`、管理「Programs_allowed_from_the_internet_without_a_limit_stand_out」 |  |
| PROG-8 | `public_programs::browser_pages_cannot_call_the_program_api` |  |
| CLI-1 | `client/spool::put_is_durable_and_survives_reopen`、`client/drive::put_online_is_stored_and_verified` |  |
| CLI-2 | `client/drive::put_offline_is_queued_with_reason_and_next_window`、`client/drive::queue_replays_in_order_with_deletes`、`end_to_end::writes_wait_while_the_host_is_down_and_replay_in_order` |  |
| CLI-3 | `client/drive::reads_offline_raise_host_offline_without_waiting`、`client/drive::reads_see_own_pending_writes` |  |
| CLI-4 | `client/drive::rejected_write_raises_keeps_op_and_queue_moves_on`、`client/spool::a_rejected_delete_is_not_replayed_over_newer_writes` |  |
| CLI-5 | `client/drive::spool_full_raises_and_keeps_nothing`、`client/spool::limit_counts_blobs_and_rejects_without_leftovers` |  |
| CLI-6 | `client/transport::stalled_response_gives_up`、`client/transport::stalled_upload_gives_up_without_waiting_twice`、`client/drive::upload_dropped_midway_stays_queued` |  |
| CLI-7 | `client/drive::download_resumes_after_drop`、`client/drive::download_failure_leaves_no_partial_file` |  |
| CLI-8 | `client/drive::lease_held_by_another_process`、`client/spool::two_handles_share_the_queue` |  |
| CLI-9 | `client/drive::key_rejected_stops_until_key_changes` |  |
| CLI-10 | `client/config::unencrypted_urls_are_only_for_this_computer` |  |
| AWAKE-1 | `rules::parse_window_forms`、`rules::window_across_midnight`、`rules::empty_schedule_never_holds_or_wakes` |  |
| AWAKE-4 | `awake::transfer_holds_a_little_past_its_end_then_pokes`、`awake::steady_stream_of_transfers_is_capped_too` |  |
| AWAKE-5 | `awake::keep_awake_past_window_end`、`awake::sleep_now_releases_until_window_end` |  |
| AWAKE-7 | `awake::backup_with_progress_is_not_capped` |  |
| BACKUP-1 | `folder_backup::off_by_default`、`folder_backup::turning_on_needs_a_folder`、`folder_backup::interval_range` |  |
| BACKUP-2 | `folder_backup::unchanged_files_are_not_copied_again`、`folder_backup::no_changes_means_no_round`、`folder_backup::run_now_ignores_the_schedule` |  |
| BACKUP-3 | `folder_backup::deleted_files_stay_in_the_backup`、`folder_backup::changed_file_overwrites_the_backup` |  |
| BACKUP-4 | `folder_backup::folder_cannot_overlap_the_cloud_folder_or_home` | 同一個磁碟的提醒，畫面沒有測到 |
| BACKUP-5 | `folder_backup::unreadable_file_is_reported_and_retried`、`folder_backup::missing_backup_folder_fails_the_round`、`folder_backup::not_enough_space_stops_the_round` |  |
| BACKUP-6 | `backup::changes_through_the_admin_entrance_save_a_backup`、`backup::daily_backups_keep_the_last_seven_days` |  |
| BACKUP-7 | `backup::a_wiped_database_offers_the_backup_and_restores_it`、`backup::setting_up_a_wiped_database_keeps_the_good_backup` |  |
| BACKUP-8 | 管理「Restoring_a_backup_tells_everyone_must_sign_in_again」、管理「Restoring_a_backup_lists_the_people_and_keys_that_still_work」 |  |
| LOG-1 | `storage::events_are_recorded`、`api_program::downloads_that_send_content_are_recorded`、管理「Every_event_in_the_service_source_has_a_name」 |  |
| LOG-3 | `explorer::save_via_temp_file_is_one_modify_and_the_temp_file_is_not_recorded`、`explorer::restart_records_the_unwatched_span`（只在 Windows） |  |
| LOG-4 | `api_web::downloading_the_same_file_again_is_one_event_with_a_count`、`link_access::a_visitor_opening_a_public_link_over_and_over_adds_one_record` |  |
| LOG-5 | `resumable::app_requests_are_marked_in_events` |  |
| MGR-2 | 管理「Crashes_restart_with_growing_delays_then_stop_trying」 |  |
| MGR-6 | 管理「Empty_values_go_last_in_both_directions」、管理「Size_and_time_sort_by_value_and_ties_keep_names_a_to_z」 |  |
| MGR-7 | 管理「Files_and_folders_land_inside_the_target_folder」、管理「An_existing_folder_is_merged_and_same_names_follow_the_overwrite_choice」、`api_admin::drag_and_drop_upload` |  |
| MGR-8 | `api_admin::file_list_says_which_files_should_not_be_opened_directly`、管理「Files_say_whether_they_should_be_opened_directly」 |  |
| MGR-9 | `api_admin::every_request_needs_the_token`、`api_admin::requests_from_browser_pages_are_refused_even_with_the_token`、`api_admin::only_loopback_names_with_this_port` |  |
| MGR-10 | `api_admin::settings_patch_changes_nothing_when_one_value_is_bad`、`api_admin::port_changes_need_a_restart` |  |
| MGR-12 | `tailscale::status_problems_have_fixes`、`tailscale::funnel_problems_have_fixes`、`api_admin::checks_page` |  |
| MGR-14 | `share_groups::names_prefer_the_owners_then_googles_then_email`、管理「Names_show_everywhere_with_the_email_as_fallback」 |  |
