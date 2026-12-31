import {createRoot} from 'react-dom/client'
import {useRef,useState} from 'react'
import {categories,states,type Finding} from './schema'
import {anchor,finding,verified} from './core'
function Manual(){
 const [text,set]=useState(''),[open,show]=useState(false),[items,update]=useState<Finding[]>([]),[edits,edit]=useState<Record<string,string>>({})
 const box=useRef<HTMLTextAreaElement>(null)
 const lines=items.filter(f=>verified(f)&&f.approval==='approved').map(f=>edits[f.id]??f.statement)
 return <main><h1>BriefReady</h1>{!open?<><textarea aria-label="Client request" onChange={e=>set(e.target.value)}/><button onClick={()=>show(!!text.trim())}>Review manually</button></>:<>
 <textarea aria-label="Select source text" ref={box} readOnly value={text}/>
 <button onClick={()=>{const b=box.current!;const e=anchor(text,b.selectionStart,b.selectionEnd);if(e.quote.trim())update([...items,finding(e)])}}>Add selection</button>
 {items.map(f=>{const change=(patch:Partial<Finding>)=>update(items.map(x=>x===f?{...x,approval:'pending',...patch}:x));return <div key={f.id}>{f.statement}<select aria-label="Category" value={f.category} onChange={e=>change({category:e.target.value as Finding['category']})}>{categories.map(x=><option key={x}>{x}</option>)}</select>
 <select aria-label="Status" value={f.status} onChange={e=>change({status:e.target.value as Finding['status']})}>{states.map(x=><option key={x}>{x}</option>)}</select>
 {verified(f)&&<button onClick={()=>change({approval:'approved'})}>Approve</button>}</div>})}
 {items.filter(f=>verified(f)&&f.approval==='approved').map((f,i)=><textarea key={f.id} aria-label={'Edit Deliverables line '+(i+1)} value={lines[i]} onChange={e=>edit({...edits,[f.id]:e.target.value})}/>)}
 <button onClick={()=>navigator.clipboard.writeText('Deliverables\n- '+lines.join('\n- '))}>Copy checklist</button></>}</main>
}
createRoot(document.getElementById('root')!).render(<Manual/>)
