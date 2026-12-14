const labels={
  ko:{
    title:'회원가입',id:'아이디',password:'비밀번호',confirm:'비밀번호 확인',submit:'가입하기',
    loginLink:'이미 계정이 있으신가요? 로그인',mismatch:'비밀번호가 일치하지 않습니다.',
    userExists:'이미 사용 중인 아이디입니다.',invalidUsername:'아이디는 1~60자이며 한글, 영문, 숫자, 밑줄, 하이픈을 사용할 수 있습니다.',
    invalidPassword:'비밀번호는 4자 이상이어야 합니다.',privateRate:'잠시 후 다시 시도하세요.',
    registrationDisabled:'현재 회원가입이 지원되지 않습니다.',error:'서비스에 접속할 수 없습니다.',
  },
  en:{
    title:'Sign up',id:'Username',password:'Password',confirm:'Confirm password',submit:'Create account',
    loginLink:'Already have an account? Log in',mismatch:'Passwords do not match.',
    userExists:'That username is already taken.',invalidUsername:'Username: 1–60 chars, letters, numbers, underscore, hyphen only.',
    invalidPassword:'Password must be at least 4 characters.',privateRate:'Please wait before trying again.',
    registrationDisabled:'Registration is not available.',error:'Could not reach the service.',
  },
};
const byId=id=>document.getElementById(id);
let lang=localStorage.getItem('trip-language')==='en'?'en':'ko';
if(!labels[lang])lang='ko';
let formError;
const tripHash=new URLSearchParams(location.hash.slice(1)).has('id') ? location.hash : '';
byId('login-link-text').href='/'+tripHash;
function render(){
  const text=labels[lang];
  document.documentElement.lang=lang;
  byId('register-title').textContent=text.title;
  byId('id-label').textContent=text.id;
  byId('password-label').textContent=text.password;
  byId('confirm-label').textContent=text.confirm;
  byId('register-submit').textContent=text.submit;
  byId('language').textContent=lang==='ko'?'English':'한국어';
  byId('login-link-text').textContent=text.loginLink;
  byId('register-error').textContent=formError?(text[formError]??text.error):'';
}
byId('language').addEventListener('click',()=>{
  lang=lang==='ko'?'en':'ko';localStorage.setItem('trip-language',lang);render();
});
byId('register-form').addEventListener('submit',async event=>{
  event.preventDefault();
  const form=event.currentTarget;
  const submit=event.submitter;
  const loginId=form.elements.loginId.value;
  const password=form.elements.password.value;
  const confirm=form.elements.confirm.value;
  if(password!==confirm){formError='mismatch';render();form.elements.confirm.select();return;}
  submit.disabled=true;
  formError=null;render();
  try{
    const response=await fetch('/api/register',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({loginId,password}),signal:AbortSignal.timeout(10000),
    });
    const result=await response.json();
    if(!response.ok)throw new Error(result.error);
    sessionStorage.setItem('wta-s','1');location.replace(tripHash ? '/planner'+tripHash : '/');
  }catch(failure){formError=failure.message;render();form.elements.password.select();}
  finally{submit.disabled=false;}
});
render();
