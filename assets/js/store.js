export const categories=['Automatización de reportes','Integración entre sistemas','Optimización de tareas','Gestión documental'];
export const areas=['Operaciones','Finanzas','Administración','Tecnología','Servicio al cliente','Otra'];
export const frequencies=['Diaria','Semanal','Mensual','Eventual'];
export const priorities=['Baja','Media','Alta'];
export const statuses=['Pendiente','En análisis','Finalizada'];
export const fields=['title','area','category','frequency','description','tools','priority'];
export const labels={title:'Título de la solicitud',area:'Área solicitante',category:'Servicio',frequency:'Frecuencia',description:'Descripción del proceso',tools:'Herramientas involucradas',priority:'Prioridad'};
export const limits={title:[5,100],description:[20,1500],tools:[2,150]};
export function validate(input={}){
 const data=Object.fromEntries(fields.map(k=>[k,String(input[k]??'').trim()])); const errors={};
 for(const [key,[min,max]] of Object.entries(limits)) if(data[key].length<min||data[key].length>max) errors[key]=`Escribe entre ${min} y ${max} caracteres.`;
 for(const [key,allowed] of Object.entries({area:areas,category:categories,frequency:frequencies,priority:priorities})) if(!allowed.includes(data[key]))errors[key]='Selecciona una opción válida.';
 return {data,errors,valid:!Object.keys(errors).length};
}
const created='2026-11-12T14:00:00.000Z';
const seed=(id,title,area,category,frequency,description,tools,priority,status)=>({id,title,area,category,frequency,description,tools,priority,status,createdAt:created,updatedAt:created,history:[{at:created,text:'Solicitud de ejemplo registrada.'},...(status==='Pendiente'?[]:[{at:created,text:`Estado: ${status}.`}])]});
export const initial=()=>[
 seed('FD-001','Automatizar reporte semanal','Operaciones',categories[0],'Semanal','Consolidar archivos CSV y generar un reporte para revisar los indicadores de operación.','Excel, CSV','Alta','En análisis'),
 seed('FD-002','Conciliar archivos de proveedores','Finanzas',categories[1],'Mensual','Comparar registros de proveedores entre dos sistemas y detectar diferencias antes del cierre.','ERP, Excel','Media','Pendiente'),
 seed('FD-003','Clasificar documentos recibidos','Administración',categories[2],'Diaria','Organizar documentos recibidos por correo y asignarles una categoría para facilitar su búsqueda.','Correo, archivos PDF','Baja','Finalizada')];
export const KEY='flowdesk.app.v3.requests'; export const DRAFT='flowdesk.app.v3.draft';
export function createStore(storage, clock=()=>new Date().toISOString()){
 const read=()=>{const raw=storage.getItem(KEY);if(raw===null){const state={next:4,requests:initial()};save(state);return state;}const state=JSON.parse(raw);if(!Number.isSafeInteger(state.next)||state.next<4||!Array.isArray(state.requests))throw Error('El almacenamiento local no tiene un formato válido.');return state;};
 const save=state=>storage.setItem(KEY,JSON.stringify(state));
 const requireData=input=>{const result=validate(input);if(!result.valid)throw Error('Revisa los campos de la solicitud.');return result.data;};
 const get=id=>read().requests.find(r=>r.id===id)||null;
 return {list:()=>read().requests,get,create(input){const data=requireData(input),state=read(),at=clock(),id=`FD-${String(state.next++).padStart(3,'0')}`;const record={...data,id,status:'Pendiente',createdAt:at,updatedAt:at,history:[{at,text:'Solicitud registrada.'}]};state.requests.push(record);save(state);return record;},update(id,input,status){const data=requireData(input);if(!statuses.includes(status))throw Error('Estado inválido.');const state=read(),record=state.requests.find(r=>r.id===id);if(!record)throw Error('Solicitud no encontrada.');const at=clock(),changes=fields.filter(k=>record[k]!==data[k]);if(changes.length)record.history.push({at,text:'Datos actualizados: '+changes.map(k=>labels[k]).join(', ')+'.'});if(record.status!==status)record.history.push({at,text:`Estado: ${record.status} → ${status}.`});if(changes.length||record.status!==status)Object.assign(record,data,{status,updatedAt:at});save(state);return record;},remove(id){const state=read(),n=state.requests.length;state.requests=state.requests.filter(r=>r.id!==id);if(state.requests.length===n)throw Error('Solicitud no encontrada.');save(state);},getDraft(){const raw=storage.getItem(DRAFT);return raw?JSON.parse(raw):null;},setDraft(input){storage.setItem(DRAFT,JSON.stringify(input));},clearDraft(){storage.removeItem(DRAFT);}};
}
export function filterRequests(items,{search='',status='',priority='',sort='recent'}={}){const needle=search.trim().toLocaleLowerCase('es');return items.filter(r=>(!needle||[r.id,r.title,r.area,r.category].some(v=>v.toLocaleLowerCase('es').includes(needle)))&&(!status||r.status===status)&&(!priority||r.priority===priority)).sort((a,b)=>sort==='title'?a.title.localeCompare(b.title,'es'):sort==='priority'?priorities.indexOf(b.priority)-priorities.indexOf(a.priority)||b.id.localeCompare(a.id):b.createdAt.localeCompare(a.createdAt)||Number(b.id.slice(3))-Number(a.id.slice(3)));}
export function metrics(items){return {total:items.length,pending:items.filter(r=>r.status==='Pendiente').length,analysis:items.filter(r=>r.status==='En análisis').length,done:items.filter(r=>r.status==='Finalizada').length};}
