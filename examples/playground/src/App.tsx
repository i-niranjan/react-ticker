import { useState } from 'react'
import { DrumPicker, TimePicker } from '@react-ticker/react'
import type { TimeValue } from '@react-ticker/react'
import './App.css'

const morning: TimeValue = { hours: 9, minutes: 30 }
const shiftStart: TimeValue = { hours: 8, minutes: 0 }
const shiftEnd: TimeValue = { hours: 18, minutes: 0 }

function formatDebugTime(value: TimeValue) {
  return [
    String(value.hours).padStart(2, '0'),
    String(value.minutes).padStart(2, '0'),
    value.seconds === undefined ? null : String(value.seconds).padStart(2, '0'),
  ]
    .filter(Boolean)
    .join(':')
}

function App() {
  const [meetingTime, setMeetingTime] = useState<TimeValue>(morning)
  const [drumTime, setDrumTime] = useState<TimeValue>({
    hours: 14,
    minutes: 15,
  })
  const [preciseTime, setPreciseTime] = useState<TimeValue>({
    hours: 20,
    minutes: 45,
    seconds: 12,
  })

  return (
    <main className="shell">
      <section className="intro">
        <div>
          <p className="eyebrow">React package playground</p>
          <h1>TimePicker visual check</h1>
        </div>
        <div className="readout">
          <span>Selected</span>
          <strong>{formatDebugTime(meetingTime)}</strong>
        </div>
      </section>

      <section className="demo-grid">
        <article className="panel primary-panel">
          <div className="panel-heading">
            <div>
              <h2>Segmented input</h2>
              <p>Keyboard driven, compact form control.</p>
            </div>
            <output>{formatDebugTime(meetingTime)}</output>
          </div>

          <div className="control-stage">
            <TimePicker
              value={meetingTime}
              onChange={setMeetingTime}
              hourFormat={12}
              minuteStep={15}
              minTime={shiftStart}
              maxTime={shiftEnd}
              aria-label="Meeting time"
            />
          </div>

          <div className="field-row">
            <span>Range</span>
            <strong>08:00 to 18:00</strong>
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>Drum picker</h2>
              <p>Touch and pointer scroll surface.</p>
            </div>
            <output>{formatDebugTime(drumTime)}</output>
          </div>

          <div className="drum-stage">
            <DrumPicker
              value={drumTime}
              onChange={setDrumTime}
              hourFormat={12}
              minuteStep={5}
              itemHeight={42}
              visibleItems={5}
              aria-label="Drum time"
            />
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2>24h with seconds</h2>
              <p>Same core state, different segment set.</p>
            </div>
            <output>{formatDebugTime(preciseTime)}</output>
          </div>

          <div className="control-stage">
            <TimePicker
              value={preciseTime}
              onChange={setPreciseTime}
              hourFormat={24}
              showSeconds
              aria-label="Precise time"
            />
          </div>
        </article>

        <article className="panel quiet-panel">
          <div className="panel-heading">
            <div>
              <h2>Disabled state</h2>
              <p>Checks opacity, cursor, and layout stability.</p>
            </div>
          </div>

          <div className="control-stage">
            <TimePicker
              defaultValue={{ hours: 11, minutes: 0 }}
              hourFormat={12}
              disabled
              aria-label="Disabled time"
            />
          </div>
        </article>
      </section>
    </main>
  )
}

export default App
