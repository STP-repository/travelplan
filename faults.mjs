export const fault=(status,code)=>Object.assign(new Error(code),{status,code});
