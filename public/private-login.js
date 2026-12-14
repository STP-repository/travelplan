const labels={
  ko:{title:'개인 여행 서비스',id:'아이디',accountPassword:'비밀번호',invalidAccount:'아이디 또는 비밀번호가 맞지 않습니다.',password:'접속 암호',submit:'열기',privateInvalid:'접속 암호가 맞지 않습니다.',
    description:'로그인하고 내 여행 일정을 열어보세요.',visualTitle:'다음 여행을 계획하세요',visualDescription:'여행지 추천부터 일정 저장과 공유까지',photoSource:'해운대해수욕장 · Vichycombo',photoCrop:'부분 표시',
    privateRate:'잠시 후 다시 시도하세요.',error:'서비스에 접속할 수 없습니다.',registerLink:'계정이 없으신가요? 회원가입'},
  en:{title:'Private travel planner',id:'Username',accountPassword:'Password',invalidAccount:'The username or password is incorrect.',password:'Access passphrase',submit:'Open planner',privateInvalid:'That passphrase is incorrect.',
    description:'Sign in to open your travel plans.',visualTitle:'Plan your next trip',visualDescription:'Find destinations, save itineraries, and share them.',photoSource:'Haeundae Beach · Vichycombo',photoCrop:'Cropped',
    privateRate:'Please wait before trying again.',error:'The planner could not be reached.',registerLink:'No account? Sign up'},
};
const byId=id=>document.getElementById(id);
let lang=localStorage.getItem('trip-language')==='en'?'en':'ko';
if(!labels[lang])lang='ko';
let error;
let requiresId=false;
let canRegister=false;
const tripHash=new URLSearchParams(location.hash.slice(1)).has('id') ? location.hash : '';
function render(){
  const text=labels[lang];
  document.documentElement.lang=lang;
  byId('access-title').textContent=text.title;
  byId('access-description').textContent=text.description;
  byId('access-visual-title').textContent=text.visualTitle;
  byId('access-visual-description').textContent=text.visualDescription;
  byId('access-photo-source').textContent=text.photoSource;
  byId('access-photo-crop').textContent=text.photoCrop;
  byId('login-id-label').textContent=text.id;
  byId('password-label').textContent=requiresId ? text.accountPassword : text.password;
  byId('login-submit').textContent=text.submit;
  byId('language').textContent=lang==='ko'?'English':'한국어';
  byId('login-error').textContent=error?(requiresId && error==='privateInvalid' ? text.invalidAccount : text[error] ?? text.error):'';
  if(canRegister){byId('register-link-text').textContent=text.registerLink;byId('register-link').hidden=false;}
}
byId('language').addEventListener('click',()=>{
  lang=lang==='ko'?'en':'ko';localStorage.setItem('trip-language',lang);render();
});
byId('private-login').addEventListener('submit',async event=>{
  event.preventDefault();
  const submit=event.submitter;
  const input=event.currentTarget.elements.password;
  submit.disabled=true;
  error=null;render();
  try{
    const loginId=byId('private-login').elements.loginId.value;
    const response=await fetch('/api/private-login',{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:input.value,loginId}),
      signal:AbortSignal.timeout(6000),
    });
    const result=await response.json();
    if(!response.ok)throw new Error(result.error);
    sessionStorage.setItem('wta-s','1');
    if (result.admin && !tripHash && location.pathname!=='/admin') {
      location.replace('/admin');
    } else if (location.pathname==='/planner' || location.pathname==='/admin' ||
               (location.pathname==='/' && !tripHash)) {
      location.reload();
    } else {
      location.replace('/planner'+tripHash);
    }
  }catch(failure){error=failure.message;input.select();render();}
  finally{submit.disabled=false;}
});
render();

try {
  const response=await fetch('/api/login-settings',{cache:'no-store',signal:AbortSignal.timeout(5000)});
  if(response.ok){
    const settings=await response.json();
    if(settings.requiresId){
      requiresId=true;
      byId('login-id-group').hidden=false;
      byId('private-login').elements.loginId.required=true;
      byId('private-login').elements.loginId.disabled=false;
    }
    canRegister=Boolean(settings.canRegister);
    byId('register-link-text').href='/register'+tripHash;
    byId('login-submit').disabled=false;
    render();
  }
  else throw new Error();
}catch{error='error';render();}
