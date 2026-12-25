// Writes a /send request from what the reader types. It calls nothing: a token must not be typed into a public page.
// Mintlify needs everything inside the exported arrow function, and gives it React's hooks.
export const RequestBuilder = () => {
  // The kinds, types and sizes POST /broadcasts/media takes.
  const FILES = {
    pdf: { label: "PDF", link: "https://example.com/report.pdf", types: { pdf: "application/pdf" }, mb: 100 },
    picture: { label: "Picture", link: "https://example.com/offer.jpg", types: { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png" }, mb: 5 },
    video: { label: "Video", link: "https://example.com/tour.mp4", types: { mp4: "video/mp4", "3gp": "video/3gpp" }, mb: 16 },
  }
  const TOKEN = "op_pat_your_token"

  const [to, setTo] = useState("+91 1234000001")
  const [template, setTemplate] = useState("")
  const [values, setValues] = useState(["Priya", "1042"])
  const [kind, setKind] = useState("none")
  const [from, setFrom] = useState("link")
  const [link, setLink] = useState("")
  const [name, setName] = useState("Report.pdf")
  const [picked, setPicked] = useState(null)
  const [fileError, setFileError] = useState("")
  const [address, setAddress] = useState("https://app.openping.in/api")
  const [how, setHow] = useState("GET")
  const [copied, setCopied] = useState("")

  const file = FILES[kind]
  const upload = file && from === "computer"
  const base = address.trim().replace(/\/+$/, "") || "https://app.openping.in/api"
  const linkBad = file && !upload && link.trim() && !/^https:\/\/[^\s/]+\.[^\s]+$/.test(link.trim())

  const header = !file ? null
    : upload ? { media_id: "MEDIA_ID", ...(kind === "pdf" && { filename: picked?.name || "Report.pdf" }) }
    : { link: link.trim() || file.link, ...(kind === "pdf" && name.trim() && { filename: name.trim() }) }
  const body = Object.fromEntries(values.map((value, i) => [String(i + 1), value.trim() || "your value"]))
  const variables = { ...(header && { header }), ...(values.length && { body }) }
  const message = {
    to: to.trim() || "PHONE_NUMBER",
    template_id: template.trim() || "YOUR_TEMPLATE_ID",
    ...(Object.keys(variables).length && { variables }),
  }

  const shell = (text) => `'${text.replaceAll("'", "'\\''")}'`
  const indent = (text, by) => text.replaceAll("\n", `\n${" ".repeat(by)}`)
  const json = JSON.stringify(message, null, 2)
  const upName = picked?.name || (file ? `your-file.${Object.keys(file.types)[0]}` : "")
  const upType = file ? file.types[upName.split(".").pop().toLowerCase()] || Object.values(file.types)[0] : ""
  // The Python and JavaScript below put the uploaded file's own id here.
  const withId = (code) => json.replace('"MEDIA_ID"', code)

  const code = {
    GET: () => `${base}/send?${[
      ["token", TOKEN], ["to", message.to], ["template_id", message.template_id],
      ...Object.entries(variables).flatMap(([part, all]) => Object.entries(all).map(([key, value]) => [`${part}.${key}`, value])),
    ].map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`).join("&")}`,
    curl: () => `${upload ? `# 1. Upload the file. The answer has a media_id.
curl -X POST ${shell(`${base}/broadcasts/media`)} \\
  -H "Authorization: Bearer ${TOKEN}" \\
  -F ${shell(`file=@"${upName.replaceAll('"', '\\"')}";type=${upType}`)}

# 2. Put that media_id in place of MEDIA_ID, and send.
` : ""}curl -X POST ${shell(`${base}/send`)} \\
  -H "Authorization: Bearer ${TOKEN}" \\
  -H "Content-Type: application/json" \\
  -d ${shell(json)}`,
    Python: () => `import requests

url = ${JSON.stringify(base)}
headers = {"Authorization": "Bearer ${TOKEN}"}
${upload ? `
with open(${JSON.stringify(upName)}, "rb") as file:
    uploaded = requests.post(
        f"{url}/broadcasts/media",
        headers=headers,
        files={"file": (${JSON.stringify(upName)}, file, "${upType}")},
        timeout=120,
    )
uploaded.raise_for_status()
` : ""}
answer = requests.post(
    f"{url}/send",
    headers=headers,
    json=${indent(withId('uploaded.json()["media_id"]'), 4)},
    timeout=30,
)
print(answer.json())`,
    JavaScript: () => `${upload ? `import { readFile } from "node:fs/promises"\n\n` : ""}const url = ${JSON.stringify(base)}
const headers = { Authorization: "Bearer ${TOKEN}" }
${upload ? `
const form = new FormData()
form.append("file", new Blob([await readFile(${JSON.stringify(upName)})], { type: "${upType}" }), ${JSON.stringify(upName)})
const uploaded = await fetch(\`\${url}/broadcasts/media\`, { method: "POST", headers, body: form })
if (!uploaded.ok) throw new Error(await uploaded.text())
const { media_id } = await uploaded.json()
` : ""}
const answer = await fetch(\`\${url}/send\`, {
  method: "POST",
  headers: { ...headers, "Content-Type": "application/json" },
  body: JSON.stringify(${indent(withId("media_id"), 2)}),
})
console.log(await answer.json())`,
  }
  const text = how === "GET" && upload ? "" : code[how]()

  const choose = (next) => {
    setKind(next)
    setLink("")
    setPicked(null)
    setFileError("")
  }
  const take = (chosen) => {
    if (!chosen) return
    const ending = chosen.name.split(".").pop().toLowerCase()
    const problem = !file.types[ending] ? `This is not a ${file.label === "PDF" ? "PDF" : file.label.toLowerCase()}. Use ${Object.keys(file.types).join(", ")}.`
      : !chosen.size ? "This file is empty."
      : chosen.size > file.mb * 1024 * 1024 ? `This file is too big. The limit is ${file.mb} MB.` : ""
    setFileError(problem)
    setPicked(problem ? null : { name: chosen.name, size: chosen.size })
  }
  const copy = () => navigator.clipboard.writeText(text).then(() => setCopied("Copied"), () => setCopied("Select the text and copy it"))
    .then(() => setTimeout(() => setCopied(""), 2500))

  const pills = (label, options, value, onChange) => (
    <div className="rb-pills" role="group" aria-label={label}>
      {options.map(([id, words]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{words}</button>
      ))}
    </div>
  )

  return (
    <div className="rb not-prose">
      <div className="rb-part">
        <p className="rb-title"><span>1</span>Who gets the message?</p>
        <label>
          Phone number
          <input type="tel" value={to} maxLength={32} autoComplete="off" onChange={(e) => setTo(e.target.value)} />
        </label>
        {!/^\s*(\+|00)/.test(to) && <p className="rb-hint">Start with + and the country code. Without it, your token must have a country code.</p>}
      </div>

      <div className="rb-part">
        <p className="rb-title"><span>2</span>Which message?</p>
        <label>
          Template ID
          <input value={template} maxLength={64} placeholder="YOUR_TEMPLATE_ID" autoComplete="off" spellCheck={false} onChange={(e) => setTemplate(e.target.value)} />
        </label>
        <p className="rb-hint">Copy it from the request on the Developers page in OpenPing.</p>
        {values.map((value, i) => (
          <label key={i}>
            {`Value for {{${i + 1}}}`}
            <input value={value} maxLength={1000} autoComplete="off" onChange={(e) => setValues(values.map((old, at) => (at === i ? e.target.value : old)))} />
          </label>
        ))}
        <div className="rb-row">
          <button type="button" className="rb-button" onClick={() => setValues([...values, ""])}>Add a value</button>
          {values.length > 0 && <button type="button" className="rb-button" onClick={() => setValues(values.slice(0, -1))}>Remove the last</button>}
        </div>
      </div>

      <div className="rb-part">
        <p className="rb-title"><span>3</span>Does the template have a file?</p>
        {pills("File", [["none", "No file"], ...Object.entries(FILES).map(([id, f]) => [id, f.label])], kind, choose)}
        {file && (
          <>
            {pills("Where the file is", [["link", "It is online"], ["computer", "It is on my computer"]], from, setFrom)}
            {upload ? (
              <>
                <label className="rb-drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); take(e.dataTransfer.files[0]) }}>
                  <strong>{picked ? picked.name : "Choose a file, or drop it here"}</strong>
                  <span>{picked ? `${picked.size < 1024 * 1024 ? `${Math.ceil(picked.size / 1024)} KB` : `${(picked.size / 1024 / 1024).toFixed(1)} MB`}. Click to change it` : `${Object.keys(file.types).join(", ")}, at most ${file.mb} MB`}</span>
                  <input type="file" aria-label="File" accept={Object.keys(file.types).map((t) => `.${t}`).join(",")} onChange={(e) => { take(e.target.files[0]); e.target.value = "" }} />
                </label>
                {fileError && <p role="alert" className="rb-bad">{fileError}</p>}
                <p className="rb-hint">The file stays on your computer. The code below uploads it when you run it. Your token needs <b>Send campaigns</b> and <b>Send by API</b>.</p>
              </>
            ) : (
              <>
                <label>
                  Address of the file
                  <input type="url" value={link} placeholder={file.link} autoComplete="off" aria-invalid={!!linkBad} onChange={(e) => setLink(e.target.value)} />
                </label>
                {linkBad ? <p role="alert" className="rb-bad">Use a full address that starts with https://</p> : <p className="rb-hint">Everyone must be able to open it without a login.</p>}
                {kind === "pdf" && (
                  <label>
                    Name that the person sees
                    <input value={name} maxLength={200} autoComplete="off" onChange={(e) => setName(e.target.value)} />
                  </label>
                )}
              </>
            )}
          </>
        )}
      </div>

      <div className="rb-part">
        <p className="rb-title"><span>4</span>Copy your request</p>
        {pills("How your software sends", [["GET", "Link (GET)"], ["curl", "curl (POST)"], ["Python", "Python (POST)"], ["JavaScript", "JavaScript (POST)"]], how, setHow)}
        {text ? (
          <div className="rb-code">
            <div><span>{how === "GET" ? "Open this link to send" : "Run this to send"}</span><button type="button" className="rb-button" onClick={copy}>Copy</button></div>
            <pre tabIndex={0} aria-label="Your request">{text}</pre>
          </div>
        ) : (
          <p role="status" className="rb-bad">A link cannot carry a file from your computer. Put the file online and choose <b>It is online</b>, or choose a POST tab.</p>
        )}
        <p role="status" className="rb-hint">{copied || <>Put your own token in place of <code>{TOKEN}</code>. Do that in your software, not here.</>}</p>
        <details>
          <summary>I do not use app.openping.in</summary>
          <label>
            Your OpenPing address
            <input type="url" value={address} autoComplete="off" onChange={(e) => setAddress(e.target.value)} />
          </label>
        </details>
      </div>
    </div>
  )
}
