export default function InputField({ placeholder, value, onChange }) {
  return (
    <input
      style={{ padding: "8px", width: "250px" }}
      placeholder={placeholder}
      value={value}
      onChange={onChange}
    />
  )
}