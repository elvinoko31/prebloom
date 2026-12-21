const defaultRoles=[{name:'情人模式',icon:'♡',desc:'溫柔、親密，提供安全感及具體欣賞。',tag:'Milo · Dear'},{name:'密友模式',icon:'☻',desc:'自然、輕鬆，像可靠嘅知己朋友。',tag:'Sam · Bro／Sis'},{name:'導師模式',icon:'✦',desc:'整理情緒、拆解問題，陪你行下一步。',tag:'Sage · Mentor'}];
const storageKey='prebloom-alpha-state';
const defaultTasks=[{text:'飲一杯水',source:'情人模式',priority:'recurring',label:'恆常項目',done:false,builtin:true},{text:'寫低今日最難受嘅一刻',source:'導師模式',priority:'medium',label:'一般優先',done:false,builtin:true},{text:'散步十分鐘',source:'自己新增',priority:'low',label:'低優先',done:true,builtin:true}];
let savedState={};try{savedState=JSON.parse(localStorage.getItem(storageKey)||'{}')}catch(e){}
let roles=Array.isArray(savedState.roles)?savedState.roles:defaultRoles;
let plan=savedState.plan||'Basic';
const roleLimits={Basic:1,Plus:3,Premium:Infinity};
let tasks=Array.isArray(savedState.tasks)?savedState.tasks:defaultTasks;
function persist(){localStorage.setItem(storageKey,JSON.stringify({tasks,roles,plan,mood:document.querySelector('#moodValue')?.dataset.mood||'未設定'}))}
let activeRole='';
const roleGrid=document.querySelector('#roleGrid'),taskList=document.querySelector('#taskList'),toast=document.querySelector('#toast');
function notify(message){toast.textContent=message;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),2200)}
const welcomeModal=document.querySelector('#welcomeModal'),welcomeAgree=document.querySelector('#welcomeAgree'),welcomeContinue=document.querySelector('#welcomeContinue');
if(!localStorage.getItem('prebloom-alpha-welcome-ack')){welcomeModal.classList.add('open');welcomeModal.setAttribute('aria-hidden','false')}
welcomeAgree.onchange=()=>{welcomeContinue.disabled=!welcomeAgree.checked};
welcomeContinue.onclick=()=>{localStorage.setItem('prebloom-alpha-welcome-ack','true');welcomeModal.classList.remove('open');welcomeModal.setAttribute('aria-hidden','true');notify('歡迎開始使用 PreBloom')};
function renderRoles(){roleGrid.innerHTML=roles.map((r,i)=>`<article class="role-card" data-role="${escapeHtml(r.name)}" tabindex="0"><div class="role-heading"><div class="role-icon" aria-hidden="true">${escapeHtml(r.icon)}</div><h3 ${r.custom?'data-user-content':''}>${escapeHtml(r.name)}</h3></div><p ${r.custom?'data-user-content':''}>${escapeHtml(r.desc)}</p><span class="role-tag" ${r.custom?'data-user-content':''}>${escapeHtml(r.tag)}</span>${r.custom?`<div class="role-manage"><button class="text-button" data-edit-role="${i}">編輯</button><button class="text-button" data-delete-role="${i}">刪除</button></div>`:''}</article>`).join('');document.querySelectorAll('[data-role]').forEach(b=>{b.onclick=(e)=>{if(e.target.closest('.role-manage'))return;openChat(b.dataset.role)}});document.querySelectorAll('[data-delete-role]').forEach(b=>b.onclick=()=>{if(confirm(window.prebloomI18n.t('確定要刪除呢個自訂角色？'))){roles.splice(Number(b.dataset.deleteRole),1);persist();renderRoles();notify('自訂角色已刪除')}});document.querySelectorAll('[data-edit-role]').forEach(b=>b.onclick=()=>editRole(Number(b.dataset.editRole)))}
function editRole(index){const role=roles[index];document.querySelector('#roleName').value=role.name.replace('（自訂）','');document.querySelector('#roleDescription').value=role.desc;document.querySelector('#roleTone').value=role.tone||'溫柔照顧';document.querySelector('#roleTerm').value=role.term||'';document.querySelector('#roleSubmit').textContent='保存修改';document.querySelector('#roleForm').dataset.editIndex=index;document.querySelector('#roleModal').classList.add('open');document.querySelector('#roleModal').setAttribute('aria-hidden','false')}
const roleOpenings={情人模式:['我喺度呀，Dear。你唔需要一次過講晒所有事情，我會陪你慢慢講。','如果你願意，我哋可以先由今日最難受嘅一刻開始。'],密友模式:['我喺度，慢慢講，唔使擔心講得唔完整。','你想我先聽你呻下，定係一齊諗下可以點做？'],導師模式:['我哋可以一步一步整理，唔需要一次過解決全部問題。','你想先釐清感受、找出可控制嘅部分，定係直接訂一個小目標？']};
function escapeHtml(value){return String(value).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
const chatMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const chatTimeline = new window.PreBloomChat({
  document,
  container: document.querySelector('#chatMessages'),
  announcer: document.querySelector('#chatAnnouncer'),
  t: source => window.prebloomI18n.t(source),
  locale: () => window.prebloomI18n.locale,
  reducedMotion: () => chatMotion.matches
});
function openChat(name){activeRole=name;const role=roles.find(r=>r.name===name);document.querySelector('#chatTitle').toggleAttribute('data-user-content',!!role.custom);document.querySelector('#chatSubtitle').toggleAttribute('data-user-content',!!role.custom);document.querySelector('#chatTitle').textContent=name;document.querySelector('#chatSubtitle').textContent=role.tag;const opening=roleOpenings[name]||['我喺度。你唔需要一次過講晒所有事情，想由邊一部分開始？','如果傾到一個有幫助嘅小步驟，我可以先整理成任務草稿，等你批准後先加入。'];document.querySelector('#chatOverlay').classList.add('open');document.querySelector('#chatOverlay').setAttribute('aria-hidden','false');chatTimeline.open(name,opening,{name:role.figureName||(role.custom?role.name.replace(/（自訂）$/,''):role.tag.split('·')[0].trim()),icon:role.icon,kind:({情人模式:'lover',密友模式:'friend',導師模式:'mentor'})[name]||'custom'});document.querySelector('#chatInput').focus()}
function closeChat(){chatTimeline.hide();document.querySelector('#chatInput').value='';document.querySelector('#chatOverlay').classList.remove('open');document.querySelector('#chatOverlay').setAttribute('aria-hidden','true')}
function renderTasks(){taskList.innerHTML=tasks.map((t,i)=>`<div class="task ${t.done?'completed':''}"><span class="priority ${escapeHtml(t.priority)}" title="${escapeHtml(t.label)}"></span><input class="check" type="checkbox" ${t.done?'checked':''} data-task="${i}" aria-label="${escapeHtml(window.prebloomI18n.t('完成任務：{task}',{task:t.builtin?window.prebloomI18n.t(t.text):t.text}))}"><div class="task-text"><strong ${t.builtin?'':'data-user-content'}>${escapeHtml(t.text)}</strong><small><span data-user-content>${escapeHtml(window.prebloomI18n.t(t.source))}</span> · <span>${escapeHtml(t.label)}</span></small></div><button class="reminder-button" data-reminder="${i}">提醒</button></div>`).join('');document.querySelectorAll('[data-task]').forEach(c=>c.onchange=()=>{tasks[Number(c.dataset.task)].done=c.checked;persist();renderTasks();notify(c.checked?'已加入已完成事項':'已重新開啟任務')});document.querySelectorAll('[data-reminder]').forEach(b=>b.onclick=()=>openReminder(Number(b.dataset.reminder)))}
function openReminder(index){const task=tasks[index];document.querySelector('#reminderTaskName').textContent=`任務：${task.text}`;document.querySelector('#reminderModal').dataset.taskIndex=index;document.querySelector('#reminderModal').classList.add('open');document.querySelector('#reminderModal').setAttribute('aria-hidden','false')}
renderRoles();renderTasks();
document.querySelector('#planBtn').textContent=`${plan==='Premium'?'Premium｜綻放版':plan==='Plus'?'Plus｜進階版':'Basic｜基本版'}`;
document.querySelector('#moodValue').dataset.mood=savedState.mood||'未設定';
if(savedState.mood)document.querySelector('#moodValue').textContent=savedState.mood;
document.querySelector('#moodBtn').onclick=()=>{const moods=['平靜','有點攰','失落','想被陪伴'];const current=document.querySelector('#moodValue');current.dataset.mood=moods[(moods.indexOf(current.dataset.mood)+1)%moods.length];current.textContent=current.dataset.mood;persist();notify('今日狀態已更新')};
document.querySelector('#addTaskBtn').onclick=()=>{const text=prompt(window.prebloomI18n.t('想加入咩下一步？'));if(text){tasks.unshift({text,source:'自己新增',priority:'low',label:'低優先',done:false});persist();renderTasks();notify('已加入 My Next Steps')}};
function closeRoleModal(){document.querySelector('#roleModal').classList.remove('open');document.querySelector('#roleModal').setAttribute('aria-hidden','true');delete document.querySelector('#roleForm').dataset.editIndex;document.querySelector('#roleSubmit').textContent='建立角色';document.querySelector('#roleForm').reset()}
document.querySelector('#customRoleBtn').onclick=()=>{const customCount=roles.filter(r=>r.custom).length;if(customCount>=roleLimits[plan]){notify(`${plan} 目前最多可建立 ${roleLimits[plan]} 個自訂角色；升級後可建立更多`);return}document.querySelector('#roleModal').classList.add('open');document.querySelector('#roleModal').setAttribute('aria-hidden','false');document.querySelector('#roleName').focus()};
document.querySelector('#closeRoleModal').onclick=closeRoleModal;
document.querySelector('#cancelRole').onclick=closeRoleModal;
document.querySelector('#roleForm').onsubmit=(e)=>{e.preventDefault();const name=document.querySelector('#roleName').value.trim();const description=document.querySelector('#roleDescription').value.trim()||window.prebloomI18n.t('你自訂嘅陪伴角色。');const tone=document.querySelector('#roleTone').value;const term=document.querySelector('#roleTerm').value.trim()||'你';const editIndex=e.target.dataset.editIndex;if(editIndex!==undefined){roles[Number(editIndex)]={...roles[Number(editIndex)],name:`${name}（自訂）`,desc:description,tone,term,tag:`${tone} · ${term}`};delete e.target.dataset.editIndex;notify('自訂角色已更新')}else{roles.push({name:`${name}（自訂）`,icon:'✦',desc:description,tone,term,tag:`${tone} · ${term}`,custom:true});notify('自訂角色已建立並保存')}persist();renderRoles();closeRoleModal();e.target.reset();document.querySelector('#roleSubmit').textContent='建立角色'};
document.querySelector('#safetyBtn').onclick=()=>notify('準備開啟 PreBloom 認證支援資源');
const privacyModal=document.querySelector('#privacyModal');
const accountModal=document.querySelector('#accountModal');
function renderIdentities(){const account=JSON.parse(localStorage.getItem('prebloom-alpha-account')||'{}');const provider=account.provider||(account.method==='phone'?'手機':'電郵');document.querySelector('#identityList').innerHTML=`<div class="identity-item"><strong>username：</strong><span data-user-content>${escapeHtml(account.username||'尚未設定')}</span></div><div class="identity-item"><strong>登入方式：</strong><span data-user-content>${escapeHtml(provider)}</span> · <span>示範，未驗證</span></div><div class="identity-item"><strong>同步偏好（尚未啟用）：</strong><span>${escapeHtml(account.syncScope||'尚未設定')}</span></div>`;document.querySelector('#accountStatus').textContent='示範帳戶：尚未接駁真正登入或跨裝置同步。'}
let accountReturnFocus=null;
function openAccount(){accountReturnFocus=document.activeElement;accountModal.classList.add('open');accountModal.setAttribute('aria-hidden','false');const hasAccount=!!localStorage.getItem('prebloom-alpha-account');document.querySelector('#continueBrowsing').textContent=hasAccount?'繼續瀏覽':'暫不登入，繼續瀏覽';accountModal.querySelector('.modal-card').scrollTop=0;document.querySelector('#closeOptionalAccount').focus();document.querySelector('#accountGuest').classList.toggle('hidden',hasAccount);document.querySelector('#accountManage').classList.toggle('hidden',!hasAccount);document.querySelector('#loginForm').classList.add('hidden');if(hasAccount){renderIdentities();if(!document.querySelector('#setPasswordBtn')){const b=document.createElement('button');b.id='setPasswordBtn';b.className='outline-button';b.type='button';b.textContent='設定 PreBloom 密碼（可選）';b.onclick=()=>{closeAccount();openPassword()};document.querySelector('#accountManage').appendChild(b)}if(!document.querySelector('#setUsernameBtn')){const b=document.createElement('button');b.id='setUsernameBtn';b.className='outline-button';b.type='button';b.textContent='設定／修改 username';b.onclick=()=>{closeAccount();openUsername()};document.querySelector('#accountManage').appendChild(b)}}}
function closeAccount(){accountModal.classList.remove('open');accountModal.setAttribute('aria-hidden','true');if(accountReturnFocus?.isConnected&&accountReturnFocus.getClientRects().length)accountReturnFocus.focus()}
document.querySelector('#accountBtn').onclick=openAccount;
document.querySelector('#closeOptionalAccount').onclick=closeAccount;
document.querySelector('#continueBrowsing').onclick=closeAccount;
accountModal.addEventListener('click',event=>{if(event.target===accountModal)closeAccount()});
document.addEventListener('keydown',event=>{if(!accountModal.classList.contains('open'))return;if(event.key==='Escape'){event.preventDefault();closeAccount();return}if(event.key==='Tab'){const controls=[...accountModal.querySelectorAll('button,input,select,textarea,a[href],[tabindex="0"]')].filter(el=>!el.disabled&&el.getClientRects().length);const first=controls[0],last=controls[controls.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}}});
document.querySelector('#showLogin').onclick=()=>{document.querySelector('#accountGuest').classList.add('hidden');document.querySelector('#loginForm').classList.remove('hidden');document.querySelector('#loginEmail').focus()};
function demoProviderLogin(provider){localStorage.setItem('prebloom-alpha-account',JSON.stringify({provider,syncScope:'暫時唔同步敏感內容',mode:'prototype',updatedAt:new Date().toISOString()}));document.querySelector('#accountBtn').textContent='示範帳戶與登入方式';closeAccount();notify(`${provider} 登入流程示範完成；正式 OAuth 尚未啟用`);if(!localStorage.getItem('prebloom-alpha-profile-seen'))openProfile()}
document.querySelector('#googleLogin').onclick=()=>demoProviderLogin('Google');
document.querySelector('#appleLogin').onclick=()=>demoProviderLogin('Apple');
['linkGoogle','linkApple','linkEmail'].forEach(id=>document.querySelector(`#${id}`).onclick=()=>notify('正式版本會要求重新驗證後先可以新增登入方式'));
document.querySelector('#loginForm').onsubmit=(e)=>{e.preventDefault();const email=document.querySelector('#loginEmail').value.trim();localStorage.setItem('prebloom-alpha-account',JSON.stringify({email,syncScope:document.querySelector('#loginSyncScope').value,mode:'prototype',updatedAt:new Date().toISOString()}));document.querySelector('#accountBtn').textContent='示範帳戶與登入方式';closeAccount();notify('示範帳戶已建立；正式登入及同步尚未啟用');if(!localStorage.getItem('prebloom-alpha-profile-seen'))openProfile()};
if(localStorage.getItem('prebloom-alpha-account')){document.querySelector('#accountBtn').textContent='示範帳戶與登入方式'}
function openPrivacy(){const p=JSON.parse(localStorage.getItem('prebloom-alpha-privacy')||'{}');document.querySelector('#privacyMemory').checked=p.memory!==false;document.querySelector('#privacyAnalytics').checked=p.analytics===true;document.querySelector('#privacySync').checked=p.sync===true;privacyModal.classList.add('open');privacyModal.setAttribute('aria-hidden','false')}
function closePrivacy(){privacyModal.classList.remove('open');privacyModal.setAttribute('aria-hidden','true')}
document.querySelector('#privacyBtn').onclick=openPrivacy;
document.querySelector('#webSettings').onclick=()=>showView('personal');
document.querySelector('#closePrivacy').onclick=closePrivacy;
document.querySelector('#manageAccount').onclick=()=>{closePrivacy();openAccount()};
const passwordModal=document.querySelector('#passwordModal');
function openPassword(){passwordModal.classList.add('open');passwordModal.setAttribute('aria-hidden','false');document.querySelector('#newPassword').focus()}
function closePassword(){passwordModal.classList.remove('open');passwordModal.setAttribute('aria-hidden','true')}
document.querySelector('#closePassword').onclick=closePassword;
document.querySelector('#cancelPassword').onclick=closePassword;
document.querySelector('#passwordForm').onsubmit=(e)=>{e.preventDefault();if(document.querySelector('#newPassword').value!==document.querySelector('#confirmPassword').value){notify('兩次密碼輸入唔一致');return}closePassword();notify('密碼設定流程完成；Prototype 不會保存真實密碼')};
const usernameModal=document.querySelector('#usernameModal');
function openUsername(){const account=JSON.parse(localStorage.getItem('prebloom-alpha-account')||'{}');document.querySelector('#usernameInput').value=account.username||'';usernameModal.classList.add('open');usernameModal.setAttribute('aria-hidden','false');document.querySelector('#usernameInput').focus()}
function closeUsername(){usernameModal.classList.remove('open');usernameModal.setAttribute('aria-hidden','true')}
document.querySelector('#closeUsername').onclick=closeUsername;
document.querySelector('#cancelUsername').onclick=closeUsername;
document.querySelector('#usernameVerify').onchange=(e)=>document.querySelector('#usernamePasswordField').classList.toggle('hidden',e.target.value!=='password');
document.querySelector('#usernameForm').onsubmit=(e)=>{e.preventDefault();const username=document.querySelector('#usernameInput').value.trim();const account=JSON.parse(localStorage.getItem('prebloom-alpha-account')||'{}');account.username=username;localStorage.setItem('prebloom-alpha-account',JSON.stringify(account));closeUsername();notify('username 已保存；正式版本會再完成唯一性檢查')};
const profileModal=document.querySelector('#profileModal');
function openProfile(){profileModal.classList.add('open');profileModal.setAttribute('aria-hidden','false')}
function closeProfile(){profileModal.classList.remove('open');profileModal.setAttribute('aria-hidden','true')}
function saveProfile(){localStorage.setItem('prebloom-alpha-profile',JSON.stringify({love:document.querySelector('#profileLove').value,support:document.querySelector('#profileSupport').value,preference:document.querySelector('#profilePreference').value.trim(),updatedAt:new Date().toISOString()}));localStorage.setItem('prebloom-alpha-profile-seen','true');closeProfile();notify('個人化設定已保存')}
document.querySelector('#profileForm').onsubmit=(e)=>{e.preventDefault();saveProfile()};
document.querySelector('#skipProfile').onclick=()=>{localStorage.setItem('prebloom-alpha-profile-seen','true');closeProfile();notify('你可以之後再設定個人化偏好')};
const advancedProfileModal=document.querySelector('#advancedProfileModal');
function openAdvancedProfile(){advancedProfileModal.classList.add('open');advancedProfileModal.setAttribute('aria-hidden','false')}
function closeAdvancedProfile(){advancedProfileModal.classList.remove('open');advancedProfileModal.setAttribute('aria-hidden','true')}
document.querySelector('#closeAdvancedProfile').onclick=closeAdvancedProfile;
document.querySelector('#skipAdvancedProfile').onclick=()=>{localStorage.setItem('prebloom-alpha-advanced-profile-seen','true');closeAdvancedProfile()};
document.querySelector('#advancedProfileForm').onsubmit=(e)=>{e.preventDefault();localStorage.setItem('prebloom-alpha-advanced-profile',JSON.stringify({gender:document.querySelector('#profileGender').value,orientation:document.querySelector('#profileOrientation').value,pronouns:document.querySelector('#profilePronouns').value.trim(),access:document.querySelector('#profileAccess').value,updatedAt:new Date().toISOString()}));localStorage.setItem('prebloom-alpha-advanced-profile-seen','true');closeAdvancedProfile();notify('進階個人化設定已保存')};
const advancedProfileBtn=document.createElement('button');advancedProfileBtn.className='outline-button';advancedProfileBtn.type='button';advancedProfileBtn.textContent='進階個人化設定';advancedProfileBtn.onclick=openAdvancedProfile;document.querySelector('#privacyModal .modal-card').appendChild(advancedProfileBtn);
const bloomPrompts=['最近一件我撐過嘅事係……','當我情緒低落時，最有幫助嘅係……','下一段人生，我想慢慢成為……'];let bloomIndex=0;
const bloomMapModal=document.querySelector('#bloomMapModal');
function openBloomMap(){bloomIndex=0;renderBloomPrompt();bloomMapModal.classList.add('open');bloomMapModal.setAttribute('aria-hidden','false')}
function closeBloomMap(){bloomMapModal.classList.remove('open');bloomMapModal.setAttribute('aria-hidden','true')}
function renderBloomPrompt(){document.querySelector('#bloomPromptLabel').firstChild.textContent=bloomPrompts[bloomIndex];document.querySelector('#bloomProgress').textContent=`${bloomIndex+1}／${bloomPrompts.length}`;const saved=JSON.parse(localStorage.getItem('prebloom-alpha-bloom-map')||'{}');document.querySelector('#bloomAnswer').value=saved[bloomIndex]||''}
function saveBloomAnswer(){const key='prebloom-alpha-bloom-map';const saved=JSON.parse(localStorage.getItem(key)||'{}');saved[bloomIndex]=document.querySelector('#bloomAnswer').value.trim();localStorage.setItem(key,JSON.stringify(saved))}
document.querySelector('#closeBloomMap').onclick=closeBloomMap;
document.querySelector('#skipBloomPrompt').onclick=()=>{if(bloomIndex<bloomPrompts.length-1){bloomIndex++;renderBloomPrompt()}else closeBloomMap()};
document.querySelector('#nextBloomPrompt').onclick=()=>{saveBloomAnswer();if(bloomIndex<bloomPrompts.length-1){bloomIndex++;renderBloomPrompt()}else{closeBloomMap();notify('Bloom Map 已保存')}};
document.querySelector('#bloomMapForm').onsubmit=(e)=>{e.preventDefault();saveBloomAnswer();closeBloomMap();notify('Bloom Map 已保存')};
const bloomMapBtn=document.createElement('button');bloomMapBtn.className='outline-button';bloomMapBtn.type='button';bloomMapBtn.textContent='Bloom Map 自我探索';bloomMapBtn.onclick=openBloomMap;document.querySelector('#privacyModal .modal-card').appendChild(bloomMapBtn);
document.querySelector('#savePrivacy').onclick=()=>{localStorage.setItem('prebloom-alpha-privacy',JSON.stringify({memory:document.querySelector('#privacyMemory').checked,analytics:document.querySelector('#privacyAnalytics').checked,sync:document.querySelector('#privacySync').checked,updatedAt:new Date().toISOString()}));closePrivacy();notify('私隱設定已保存')};
document.querySelector('#exportData').onclick=()=>{const data={state:JSON.parse(localStorage.getItem(storageKey)||'{}'),privacy:JSON.parse(localStorage.getItem('prebloom-alpha-privacy')||'{}'),feedback:JSON.parse(localStorage.getItem('prebloom-alpha-feedback')||'[]'),exportedAt:new Date().toISOString()};const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='prebloom-personal-alpha-data.json';a.click();URL.revokeObjectURL(a.href);notify('本機資料已匯出')};
document.querySelector('#deleteLocalData').onclick = () => {
  if (!confirm(window.prebloomI18n.t('確定要清除呢個瀏覽器入面嘅 PreBloom Prototype 資料？此操作無法還原。'))) return;
  const keys = Object.keys(localStorage).filter(key => key.startsWith('prebloom-alpha-'));
  keys.forEach(key => localStorage.removeItem(key));
  location.reload();
};
function openFeedback(){document.querySelector('#feedbackModal').classList.add('open');document.querySelector('#feedbackModal').setAttribute('aria-hidden','false');document.querySelector('#feedbackForm').classList.remove('hidden');document.querySelector('#feedbackDone').classList.add('hidden');document.querySelector('#feedbackText').focus()}
function closeFeedback(){document.querySelector('#feedbackModal').classList.remove('open');document.querySelector('#feedbackModal').setAttribute('aria-hidden','true')}
document.querySelector('#helpBtn').onclick=openFeedback;
document.querySelector('#closeFeedback').onclick=closeFeedback;
document.querySelector('#cancelFeedback').onclick=closeFeedback;
document.querySelector('#doneFeedback').onclick=closeFeedback;
document.querySelector('#feedbackForm').onsubmit=(e)=>{e.preventDefault();const item={category:document.querySelector('#feedbackCategory').value,text:document.querySelector('#feedbackText').value.trim(),anonymous:document.querySelector('#feedbackAnonymous').checked,createdAt:new Date().toISOString()};const key='prebloom-alpha-feedback';let items=[];try{items=JSON.parse(localStorage.getItem(key)||'[]')}catch(err){}items.push(item);localStorage.setItem(key,JSON.stringify(items));e.target.classList.add('hidden');document.querySelector('#feedbackDone').classList.remove('hidden');notify('意見已提交')};
document.querySelector('#feedbackText').oninput=(e)=>{document.querySelector('#feedbackCount').textContent=`${e.target.value.length}／1000`};
document.querySelector('#feedbackModal').onclick=(e)=>{if(e.target.id==='feedbackModal')closeFeedback()};
document.addEventListener('keydown',(e)=>{if(e.key==='Escape'&&document.querySelector('#feedbackModal').classList.contains('open'))closeFeedback()});
const assessmentDescriptions={MBTI:'了解你嘅自然傾向、優勢及可以發展嘅能力。',情緒檢視:'用簡短問題了解你今日嘅情緒及心理天氣。',專注力:'了解專注力及執行功能嘅日常表現，方便選擇更合適嘅支援方式。'};
const assessmentQuestions={MBTI:'當你有一日空閒時間，你通常比較想點樣使用？',情緒檢視:'最近幾日，你整體感覺比較接近邊一種狀態？',專注力:'過去一段時間，你完成一項需要專注嘅事情時有幾困難？'};
function openAssessment(name){document.querySelector('#assessmentModal').dataset.tool=name;document.querySelector('#assessmentTitle').textContent=name;document.querySelector('#assessmentDescription').textContent=assessmentDescriptions[name]||'一個幫助你了解自己嘅工具。';document.querySelector('#assessmentIntro').classList.remove('hidden');document.querySelector('#assessmentQuestion').classList.add('hidden');document.querySelector('#assessmentResult').classList.add('hidden');document.querySelector('#assessmentModal').classList.add('open');document.querySelector('#assessmentModal').setAttribute('aria-hidden','false')}
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>openAssessment(b.dataset.tool));
document.querySelector('#closeAssessment').onclick=()=>{document.querySelector('#assessmentModal').classList.remove('open');document.querySelector('#assessmentModal').setAttribute('aria-hidden','true')};
document.querySelector('#cancelAssessment').onclick=()=>document.querySelector('#closeAssessment').click();
document.querySelector('#startAssessment').onclick=()=>{const name=document.querySelector('#assessmentModal').dataset.tool;document.querySelector('#assessmentIntro').classList.add('hidden');document.querySelector('#assessmentQuestion').classList.remove('hidden');document.querySelector('#questionText').textContent=assessmentQuestions[name];const options=name==='MBTI'?['自己一個人慢慢充電','同熟悉嘅人見面','視乎當日狀態','暫時唔想回答']:name==='情緒檢視'?['比較平靜','有少少攰或緊張','比較低落','暫時唔想回答']:['幾乎冇困難','有時會困難','經常會困難','暫時唔想回答'];document.querySelector('#questionOptions').innerHTML=options.map(o=>`<button class="question-option">${o}</button>`).join('');document.querySelectorAll('.question-option').forEach(b=>b.onclick=()=>{document.querySelector('#assessmentQuestion').classList.add('hidden');document.querySelector('#assessmentResult').classList.remove('hidden');document.querySelector('#resultTitle').textContent='你已經完成一次自我了解';document.querySelector('#resultText').textContent=`你選擇了「${b.textContent}」。呢個答案可以作為你之後同 PreBloom 傾偈嘅起點。`})};
document.querySelector('#closeChat').onclick=closeChat;
document.querySelector('#chatForm').onsubmit=(e)=>{e.preventDefault();const input=document.querySelector('#chatInput');const value=input.value.trim();if(!value)return;const responses={情人模式:'多謝你同我講，寶貝。你願意面對呢份感受，已經係一個好勇敢嘅小步驟。我會陪你慢慢整理。',密友模式:'我聽到喇。你頭先講得幾清楚，至少你冇再一個人收埋晒。你想我陪你拆開睇下嗎？',導師模式:'我整理到你而家有一份感受，同一個可能想處理嘅方向。你想唔想將下一步縮細成一件今日做得到嘅事？'};chatTimeline.send(activeRole,value,responses[activeRole]||responses['密友模式']);input.value='';};
document.querySelector('#addChatTask').onclick=()=>{tasks.unshift({text:window.prebloomI18n.t('整理{role}對話後嘅下一步',{role:window.prebloomI18n.t(activeRole)}),source:activeRole,priority:'low',label:'低優先',done:false});persist();renderTasks();notify('已加入 My Next Steps')};
const memoryModal=document.querySelector('#memoryModal');
function openMemory(){document.querySelector('#memorySuggestion').textContent=`我可以將你喺${activeRole}頭先分享嘅內容整理成一項記憶，方便日後理解你。`;memoryModal.classList.add('open');memoryModal.setAttribute('aria-hidden','false')}
function closeMemory(){memoryModal.classList.remove('open');memoryModal.setAttribute('aria-hidden','true')}
document.querySelector('#saveChatMemory').onclick=openMemory;
document.querySelector('#closeMemory').onclick=closeMemory;
document.querySelector('#cancelMemory').onclick=closeMemory;
document.querySelector('#confirmMemory').onclick = () => {
  const scope = document.querySelector('#memoryScope').value;
  closeMemory();
  if (scope === 'none' || scope === 'current') {
    notify('呢次選擇唔會寫入本機儲存');
    return;
  }
  notify('記憶保存及分享仍在示範階段');
};
document.querySelector('#planBtn').onclick=()=>{document.querySelector('#planModal').classList.add('open');document.querySelector('#planModal').setAttribute('aria-hidden','false')};
document.querySelector('#closePlanModal').onclick=()=>{document.querySelector('#planModal').classList.remove('open');document.querySelector('#planModal').setAttribute('aria-hidden','true')};
document.querySelectorAll('[data-plan]').forEach(b=>b.onclick=()=>{plan=b.dataset.plan;persist();document.querySelector('#planBtn').textContent=`${plan==='Premium'?'Premium｜綻放版':plan==='Plus'?'Plus｜進階版':'Basic｜基本版'}`;document.querySelector('#planModal').classList.remove('open');document.querySelector('#planModal').setAttribute('aria-hidden','true');notify(`已切換至 ${document.querySelector('#planBtn').textContent}`)});
document.querySelector('#closeReminderModal').onclick=()=>{document.querySelector('#reminderModal').classList.remove('open');document.querySelector('#reminderModal').setAttribute('aria-hidden','true')};
document.querySelector('#cancelReminder').onclick=()=>document.querySelector('#closeReminderModal').click();
document.querySelector('#saveReminder').onclick=()=>{const i=Number(document.querySelector('#reminderModal').dataset.taskIndex);tasks[i].reminder={channel:document.querySelector('#reminderChannel').value,tone:document.querySelector('#reminderTone').value,time:document.querySelector('#reminderTime').value};persist();document.querySelector('#closeReminderModal').click();notify('提醒設定已保存')};
function showView(name) {
  if (!['home', 'preferences', 'personal'].includes(name)) return;
  document.querySelectorAll('.app-view').forEach(view => { view.hidden = view.id !== `${name}View`; });
  document.querySelectorAll('[data-view]').forEach(button => {
    if (button.dataset.view === name) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  window.scrollTo({ top: 0, behavior: 'instant' });
  const title = document.querySelector(`#${name}View h1`);
  if (title) { title.setAttribute('tabindex', '-1'); title.focus({ preventScroll: true }); }
}
document.querySelectorAll('[data-view]').forEach(button => { button.onclick = () => showView(button.dataset.view); });
document.querySelector('#personalProfile').onclick = openProfile;
document.querySelector('#personalAccess').onclick = openAdvancedProfile;
const accountBack = document.createElement('button');
accountBack.type = 'button';
accountBack.className = 'outline-button';
accountBack.textContent = '返回個人中心';
accountBack.onclick = () => { closeAccount(); showView('personal'); };
document.querySelector('#accountManage').appendChild(accountBack);
window.addEventListener('prebloom:languagechange', () => { renderTasks(); chatTimeline.refreshLabels(); });
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}))}
