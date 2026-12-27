import { Field } from './Controls.jsx'

export const environments = ['production', 'staging', 'development']

export default function ServiceForm({ item }) {
  return <>
    <Field label="Name" name="name" defaultValue={item?.name} required pattern={String.raw`.*\S.*`} maxLength={100}/>
    <Field label="Public URL" name="url" type="url" pattern="https?://.+" required
      defaultValue={item?.url} maxLength={2048} placeholder="https://example.org"/>
    <small>Use a public HTTP or HTTPS address without credentials or secrets.</small>
    <Field label="Environment" name="environment" options={environments} defaultValue={item?.environment}/>
    <Field label="Description" multiline name="description" maxLength={2000} defaultValue={item?.description}/>
  </>
}
