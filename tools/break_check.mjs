// 故意弄壞：複製一份網頁或服務，一次改壞一個地方，對應的案例必須因此失敗。
// 用法：node tools/break_check.mjs [第幾項 ...]，不寫就全部做。原本的程式不會被動到。
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const tests = join(root, 'arthur-drive-playwright');
/** 要弄壞的子 repo：測試用哪個環境變數指到它、不進版控但執行時用得到的資料夾。兩個都不用建置。 */
const PARTS = {
  web: { dir: 'arthur-drive-web', env: 'WEB_DIR', links: [] },
  host: { dir: 'arthur-drive-host', env: 'HOST_DIR', links: ['.venv'] },
};
const HOST = 'src/arthur_drive_host';

/** why 是失敗訊息裡要出現的字，確認是因為這個原因失敗，不是別的地方剛好出錯。 */
const BREAKS = [
  { what: '同名的檔案不問就覆蓋', part: 'web', file: 'js/upload.js', from: 'if (check.exists && !job.overwrite && !(await agreeToOverwrite(job))) return;', to: 'if (check.exists) job.overwrite = true;', cases: ['UP-4'], why: /甲\.txt/ },
  { what: '覆蓋時舊檔沒有留在垃圾桶', part: 'host', file: `${HOST}/storage.py`, from: '                _replace_file(tmp_path, target.path)\n                return trash_id', to: '                _replace_file(tmp_path, target.path)\n                os.remove(destination)\n                return trash_id', cases: ['FILE-4'], why: /trash/ },
  { what: '刪除直接永久刪掉', part: 'host', file: `${HOST}/storage.py`, from: '                self.own_writes.claim(segments, subtree=True)\n                os.rename(target.path, destination)', to: '                self.own_writes.claim(segments, subtree=True)\n                shutil.rmtree(target.path) if target.is_dir else os.remove(target.path)', cases: ['FILE-5'], why: /trash|toBeHidden/ },
  { what: '上傳少送最後一個 byte', part: 'web', file: 'js/upload.js', from: 'xhr.send(job.file);', to: 'xhr.send(job.file.slice(0, -1));', cases: ['UP-1'], why: /toEqual/ },
  { what: '登入沒有存在瀏覽器裡', part: 'web', file: 'js/auth.js', from: '  store.save("session", session);\n', to: '', cases: ['AUTH-2'], why: /toBeVisible/ },
  { what: '重新登入後不重送原本的請求', part: 'web', file: 'js/api.js', from: 'return request(method, path, { ...options, retryOn401: false });', to: 'throw await toError(response);', cases: ['AUTH-4'], why: /toBeVisible/ },
  { what: '換了帳號還是把原本的請求送出去', part: 'web', file: 'js/app.js', from: '    throw new api.IdentityChanged();\n', to: '', cases: ['AUTH-6'], why: /toEqual/ },
  { what: '登出時畫面沒有收起來', part: 'web', file: 'js/app.js', from: '  if (!everywhere) auth.signOut();\n  hideScreen();\n', to: '  if (!everywhere) auth.signOut();\n', cases: ['AUTH-7'], why: /toBeHidden/ },
  { what: '登入憑證放進下載的網址', part: 'web', file: 'js/browser.js', from: 'openFrame(api.apiUrl(url));', to: 'openFrame(`${api.apiUrl(url)}?t=${api.authHeaders().Authorization}`);', cases: ['AUTH-16'], why: /download/ },
  { what: '連結的隨機碼放進網址', part: 'web', file: 'js/app.js', from: '      info = await api.request("GET", "/web/v1/link", { retryOn401: false });\n    } catch', to: '      info = await api.request("GET", `/web/v1/link?c=${state.route.link}`, { retryOn401: false });\n    } catch', cases: ['LINK-14'], why: /送給服務的網址/ },
  { what: '有一個 API 忘了檢查登入', part: 'host', file: `${HOST}/api_web.py`, from: '        principal = require_principal()\n        query = request.args.get("q", "")', to: '        principal = g.principal or access.user_principal(settings.owner_email)\n        query = request.args.get("q", "")', cases: ['PUB-2'], why: /search/ },
  { what: '說明裡寫出上層資料夾的名稱', part: 'host', file: `${HOST}/api_common.py`, from: 'exc.message_from(g.get("base", ()))', to: 'exc.message', cases: ['SHARE-5'], why: /家/ },
  { what: '公開連結可以寫入', part: 'host', file: `${HOST}/access.py`, from: 'link.role if link.signed_in else rules.VIEWER', to: 'link.role if link.signed_in else rules.EDITOR', cases: ['LINK-2'], why: /toBeHidden|403/ },
  { what: '畫面說的 zip 檔名自己猜', part: 'web', file: 'js/browser.js', from: 'ticket.name || zipName', to: 'zipName', cases: ['DOWN-4'], why: /畫面說的/ },
  { what: 'zip 漏掉空的資料夾', part: 'host', file: `${HOST}/archives.py`, from: '            if not entries:\n                yield arc, None, 0\n', to: '', cases: ['DOWN-8'], why: /空的/ },
  { what: '全選時選到過濾掉的項目', part: 'web', file: 'js/browser.js', from: '  for (const name of visibleNames()) view.selected.add(name);', to: '  for (const entry of view.listing.entries) view.selected.add(entry.name);', cases: ['ORG-4'], why: /b1\.txt/ },
  { what: '刪到一半斷線還繼續刪', part: 'web', file: 'js/browser.js', from: '        stopped = error;\n        break;', to: '        failed.push({ name: entry.name, reason: "" });\n        continue;', cases: ['ORG-5'], why: /沒有再送|toBeVisible/ },
  { what: '斷線時按重新整理，清單不見', part: 'web', file: 'js/browser.js', from: '    if (listed) return;\n', to: '', cases: ['OFF-3'], why: /toBeVisible/ },
  { what: '連回來之後不會自己恢復', part: 'web', file: 'js/offline.js', from: '    if (document.visibilityState === "visible") tryNow();\n  }, delay);', to: '  }, delay);', cases: ['OFF-6'], why: /toBeHidden/ },
  { what: '沒有送出內容也記進活動紀錄', part: 'host', file: `${HOST}/api_common.py`, from: 'if request.method == "GET" and response.status_code in (200, 206):', to: 'if True:', cases: ['LOG-8'], why: /預覽/ },
];

const wanted = process.argv.slice(2).map(Number);
const copies = {};
/** 第一次用到時才複製。 */
function copyOf(part) {
  if (copies[part]) return copies[part];
  const source = join(root, PARTS[part].dir);
  const copy = (copies[part] = mkdtempSync(join(tmpdir(), `break-check-${part}-`)));
  for (const name of execFileSync('git', ['-C', source, 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' }).split('\0').filter(Boolean)) if (existsSync(join(source, name))) cpSync(join(source, name), join(copy, name), { recursive: true });
  for (const d of PARTS[part].links) if (existsSync(join(source, d))) symlinkSync(join(source, d), join(copy, d));
  return copy;
}

let bad = 0;
try {
  for (const [i, b] of BREAKS.entries()) {
    if (wanted.length && !wanted.includes(i + 1)) continue;
    const copy = copyOf(b.part);
    const path = join(copy, b.file);
    const good = readFileSync(path, 'utf8');
    if (good.split(b.from).length !== 2) { console.log(`❌ ${i + 1}. ${b.what}：找不到要改的程式，程式改過了，這一項要更新`); bad++; continue; }
    writeFileSync(path, good.replace(b.from, () => b.to));
    const out = join(copy, `results_${i}.json`);
    spawnSync('npx', ['playwright', 'test', '-g', b.cases.map((c) => `@${c}\\b`).join('|'), '--reporter=json', '--workers=1', `--output=${join(copy, 'output')}`], { cwd: tests, env: { ...process.env, BUILT: '1', [PARTS[b.part].env]: copy, PLAYWRIGHT_JSON_OUTPUT_NAME: out }, stdio: 'ignore' });
    writeFileSync(path, good);
    const specs = [];
    (function walk(list) { for (const s of list) { specs.push(...(s.specs ?? [])); walk(s.suites ?? []); } })(JSON.parse(readFileSync(out, 'utf8')).suites);
    for (const id of b.cases) {
      const mine = specs.filter((s) => s.tags.includes(id));
      const errors = mine.flatMap((s) => s.tests.flatMap((t) => t.results.flatMap((r) => r.errors.map((e) => e.message.replaceAll(/\u001b\[[\d;]*m/g, '')))));
      const caught = errors.find((e) => b.why.test(e));
      if (!caught) bad++;
      console.log(`${caught ? '✅' : '❌'} ${i + 1}. ${b.what} → ${id} ${caught ? '有抓到' : errors.length ? '失敗了，但不是因為這個原因' : '沒有失敗，案例寫得不夠好'}：${(caught ?? errors[0] ?? '').split('\n').filter((l) => l.trim()).slice(0, 4).join(' ｜ ').slice(0, 220)}`);
    }
  }
} finally { for (const copy of Object.values(copies)) rmSync(copy, { recursive: true, force: true }); }
process.exitCode = bad ? 1 : 0;
