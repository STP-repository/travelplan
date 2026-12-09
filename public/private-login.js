const labels={
  ko:{title:'개인 여행 서비스',id:'아이디',accountPassword:'비밀번호',invalidAccount:'아이디 또는 비밀번호가 맞지 않습니다.',password:'접속 암호',submit:'열기',privateInvalid:'접속 암호가 맞지 않습니다.',
    privateRate:'잠시 후 다시 시도하세요.',error:'서비스에 접속할 수 없습니다.'},
  en:{title:'Private travel planner',id:'Username',accountPassword:'Password',invalidAccount:'The username or password is incorrect.',password:'Access passphrase',submit:'Open planner',privateInvalid:'That passphrase is incorrect.',
    privateRate:'Please wait before trying again.',error:'The planner could not be reached.'},
};
const byId=id=>document.getElementById(id);
let lang=localStorage.getItem('trip-language') || (navigator.language.startsWith('ko')?'ko':'en');
if(!labels[lang])lang='ko';
let error;
let requiresId=false;
function render(){
  const text=labels[lang];
  document.documentElement.lang=lang;
  byId('access-title').textContent=text.title;
  byId('login-id-label').textContent=text.id;
  byId('password-label').textContent=requiresId ? text.accountPassword : text.password;
  byId('login-submit').textContent=text.submit;
  byId('language').textContent=lang==='ko'?'English':'한국어';
  byId('login-error').textContent=error?(requiresId && error==='privateInvalid' ? text.invalidAccount : text[error] ?? text.error):'';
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
    location.reload();
  }catch(failure){error=failure.message;input.select();render();}
  finally{submit.disabled=false;}
});
render();

try {
  const response=await fetch('/api/login-settings',{cache:'no-store',signal:AbortSignal.timeout(5000)});
  if(response.ok && (await response.json()).requiresId){
    requiresId=true;
    byId('login-id-group').hidden=false;
    byId('private-login').elements.loginId.required=true;
    render();
  }
}catch{}
