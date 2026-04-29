import { useState, useEffect, useCallback } from 'react'
import { incidentAPI } from '../api/client'
import { useToast } from '../context/ToastContext'

import {
  Page, PageHeader, Card, Table, SeverityPill,
  StatusBadge, Btn, Loading, EmptyState, Modal, Field
} from '../components/ui'

import s from "./IncidentsPage.module.css"

const STATUSES = ['open','investigating','resolved','closed']

export default function IncidentsPage(){

  const toast = useToast()

  const [data,setData] = useState({total:0,items:[]})
  const [stats,setStats] = useState({})
  const [loading,setLoading] = useState(true)

  const [modal,setModal] = useState(false)
  const [editing,setEditing] = useState(null)

  const [form,setForm] = useState({
    title:'',
    description:'',
    attack_type:'',
    severity:'HIGH',
    status:'open'
  })

  const [filters,setFilters] = useState({
    status:'',
    severity:'',
    search:''
  })

  const load = useCallback(async () => {

    setLoading(true)

    try{

      const [r,s] = await Promise.all([
        incidentAPI.list({limit:200,...filters}),
        incidentAPI.stats()
      ])

      setData(r.data)
      setStats(s.data)

    }catch{
      toast('Failed to load incidents','error')
    }

    setLoading(false)

  },[filters])

  useEffect(()=>{load()},[load])


/* ===============================
   EDIT INCIDENT
================================ */

  const openEdit = (inc)=>{
    setEditing(inc.id)

    setForm({
      title:inc.title,
      description:inc.description || '',
      attack_type:inc.attack_type,
      severity:inc.severity,
      status:inc.status
    })

    setModal(true)
  }


/* ===============================
   SAVE EDIT
================================ */

  const saveEdit = async ()=>{

    try{

      await incidentAPI.update(editing,form)

      toast('Incident updated')

      setModal(false)
      load()

    }catch{
      toast('Update failed','error')
    }

  }


/* ===============================
   DELETE INCIDENT
================================ */

  const deleteIncident = async(id)=>{

    if(!confirm('Delete this incident?')) return

    try{

      await incidentAPI.delete(id)

      toast('Incident deleted')

      load()

    }catch{
      toast('Delete failed','error')
    }

  }


/* ===============================
   CHANGE STATUS
================================ */

  const changeStatus = async(id,status)=>{

    try{

      await incidentAPI.update(id,{status})

      toast(`Marked as ${status}`)

      load()

    }catch{
      toast('Update failed','error')
    }

  }

  const createIncident = async () => {
  try {
    await incidentAPI.create(form)

    toast('Incident created')

    setModal(false)
    load()

  } catch (e) {
    console.error(e)
    toast('Create failed', 'error')
  }
}


  return(

    <Page>

      <PageHeader
        title="Incident Log"
        desc={`${data.total} total incidents`}
        action={
  <Btn 
    className={s.newBtn}
    onClick={() => {
      setEditing(null)   // important (new mode)
      setForm({
        title:'',
        description:'',
        attack_type:'',
        severity:'HIGH',
        status:'open'
      })
      setModal(true)
    }}
  >
    + New Incident
  </Btn>
}
      />


{/* ===============================
   STATS
================================ */}

      <div className={s.statsRow}>

        {[
          {label:'Total',value:stats.total||0},
          {label:'Open',value:stats.open||0},
          {label:'Investigating',value:stats.investigating||0},
          {label:'Resolved',value:stats.resolved||0},
          {label:'Critical',value:stats.critical||0}
        ].map(stat => (

          <div key={stat.label} className={s.statBox}>

            <div className={s.statLabel}>
              {stat.label}
            </div>

            <div className={s.statValue}>
              {stat.value}
            </div>

          </div>

        ))}

      </div>


{/* ===============================
   FILTERS
================================ */}

      <div className={s.filterRow}>

        <input
          placeholder="Search incidents..."
          value={filters.search}
          onChange={e=>setFilters(f=>({...f,search:e.target.value}))}
          className={s.search}
        />

        <select
          value={filters.status}
          onChange={e=>setFilters(f=>({...f,status:e.target.value}))}
          className={s.select}
        >
          <option value="">All Statuses</option>
          {STATUSES.map(x=><option key={x}>{x}</option>)}
        </select>

        <Btn variant="secondary" onClick={load}>
          ↻
        </Btn>

      </div>


{/* ===============================
   TABLE
================================ */}

      <Card>

        {loading ? <Loading/> :

        data.items.length===0 ? (

          <EmptyState icon="⛊" text="No incidents found"/>

        ) : (

          <Table headers={['#','Title','Type','Severity','Status','Source IP','Target','Created','Actions']}>

            {data.items.map(inc=>(

              <tr key={inc.id} className={s.row}>

                <td>{inc.id}</td>

                <td>{inc.title}</td>

                <td>{inc.attack_type}</td>

                <td>
                  <SeverityPill level={inc.severity}/>
                </td>

                <td>
                  <StatusBadge status={inc.status}/>
                </td>

                <td>{inc.source_ip || '—'}</td>

                <td>{inc.target_ip || '—'}</td>

                <td>{new Date(inc.created_at).toLocaleDateString()}</td>

                <td className={s.actionsCell}>

                  <div className={s.actions}>

                    <Btn
                      className={s.editBtn}
                      onClick={()=>openEdit(inc)}
                    >
                      Edit
                    </Btn>

                    <Btn
                      className={s.investigateBtn}
                      onClick={()=>changeStatus(inc.id,'investigating')}
                    >
                      Investigate
                    </Btn>

                    <Btn
                      className={s.resolveBtn}
                      onClick={()=>changeStatus(inc.id,'resolved')}
                    >
                      Resolve
                    </Btn>

                    <button
                      className={s.deleteBtn}
                      onClick={()=>deleteIncident(inc.id)}
                    >
                      ✕
                    </button>

                  </div>

                </td>

              </tr>

            ))}

          </Table>

        )}

      </Card>


{/* ===============================
   EDIT MODAL
================================ */}

      {modal && (

<Modal
  title={editing ? "Edit Incident" : "New Incident"}
  onClose={()=>setModal(false)}
>

          <div style={{display:'flex',flexDirection:'column',gap:12}}>

            <Field label="Title">

              <input
                value={form.title}
                onChange={e=>setForm({...form,title:e.target.value})}
              />

            </Field>

            <Field label="Description">

              <textarea
                value={form.description}
                onChange={e=>setForm({...form,description:e.target.value})}
              />

            </Field>

            <Btn onClick={editing ? saveEdit : createIncident}>
  {editing ? 'Save Changes' : 'Create Incident'}
</Btn>

          </div>

        </Modal>

      )}

    </Page>

  )

}