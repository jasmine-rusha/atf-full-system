import { useState, useEffect, useCallback } from "react"
import { predictAPI } from "../api/client"
import { useToast } from "../context/ToastContext"

import {
  Page,
  PageHeader,
  Card,
  Table,
  SeverityPill,
  Btn,
  Loading,
  EmptyState
} from "../components/ui"

import s from "./HistoryPage.module.css"

export default function HistoryPage() {

  const toast = useToast()

  const [data, setData] = useState({
    total: 0,
    items: []
  })

  const [loading, setLoading] = useState(true)

  const [filter, setFilter] = useState({
    severity: "",
    model_type: ""
  })

  const load = useCallback(async () => {

    setLoading(true)

    try {

      const r = await predictAPI.history({
        limit: 100,
        ...filter
      })

      setData(r.data)

    } catch {

      toast("Failed to load history", "error")

    }

    setLoading(false)

  }, [filter])

  useEffect(() => {
    load()
  }, [load])


  const handleFeedback = async (id, feedback) => {

    try {

      await predictAPI.feedback(id, {
        feedback,
        is_false_positive: feedback === "incorrect"
      })

      toast("Feedback saved")

    } catch {

      toast("Failed to save feedback", "error")

    }

  }


  return (

    <Page>

      <PageHeader
        title="Prediction Log"
        desc={`${data.total} total predictions`}
        action={<Btn variant="secondary" onClick={load}>↻ Refresh</Btn>}
      />


      {/* FILTERS */}

      <div className={s.filterBar}>

        {["", "LOW", "MEDIUM", "HIGH", "CRITICAL"].map(sev => (

          <button
            key={sev}
            onClick={() =>
              setFilter(f => ({ ...f, severity: sev }))
            }
            className={`${s.filterBtn} ${
              filter.severity === sev ? s.filterBtnActive : ""
            }`}
          >
            {sev || "All Severities"}
          </button>

        ))}

        {["", "Classical ML", "Generative AI"].map(type => (

          <button
            key={type}
            onClick={() =>
              setFilter(f => ({ ...f, model_type: type }))
            }
            className={`${s.filterBtn} ${
              filter.model_type === type ? s.filterModelActive : ""
            }`}
          >
            {type || "All Models"}
          </button>

        ))}

      </div>


      {/* TABLE */}

      <Card className={s.tableCard}>

        {loading ? (

          <Loading />

        ) : data.items.length === 0 ? (

          <EmptyState
            icon="◎"
            text="No predictions yet — run your first prediction"
          />

        ) : (

          <div className={s.tableWrapper}>

            <Table
              headers={[
                "#",
                "Attack Type",
                "Model",
                "Type",
                "Confidence",
                "Severity",
                "Risk",
                "Feedback",
                "Date"
              ]}
            >

              {data.items.map(p => (

                <tr key={p.id} className={s.tableRow}>

                  <td className={s.idText}>{p.id}</td>

                  <td className={s.attackText}>
                    {p.predicted_attack}
                  </td>

                  <td className={s.modelText}>
                    {p.model_used}
                  </td>

                  <td className={
                    p.model_type === "Classical ML"
                      ? s.classicalType
                      : s.genaiType
                  }>
                    {p.model_type}
                  </td>

                  <td className={s.confidenceText}>
                    {(p.confidence * 100).toFixed(1)}%
                  </td>

                  <td>
                    <SeverityPill level={p.severity}/>
                  </td>

                  <td className={
                    p.risk_score > .7
                      ? s.riskHigh
                      : p.risk_score > .4
                      ? s.riskMedium
                      : s.riskLow
                  }>
                    {(p.risk_score * 100).toFixed(0)}%
                  </td>

                  <td>

                    {p.feedback ? (

                      <span className={s.feedbackText}>
                        {p.feedback}
                      </span>

                    ) : (

                      <div className={s.feedbackBtns}>

                        {["correct","incorrect","unsure"].map(f => (

                          <button
                            key={f}
                            onClick={()=>handleFeedback(p.id,f)}
                            className={s.feedbackBtn}
                          >
                            {f}
                          </button>

                        ))}

                      </div>

                    )}

                  </td>

                  <td className={s.dateText}>
                    {new Date(p.created_at).toLocaleString()}
                  </td>

                </tr>

              ))}

            </Table>

          </div>

        )}

      </Card>

    </Page>

  )

}