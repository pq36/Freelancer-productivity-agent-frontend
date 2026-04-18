import axios from "axios"

const API_BASE = process.env.REACT_APP_API_BASE_URL || "http://localhost:5000"

export const sendMessage = async (input, mode = "user") => {
  const { data } = await axios.post(`${API_BASE}/api/chat`, {
    input,
    mode,
  })
  return data
}

export const fetchHistory = async () => {
  const { data } = await axios.get(`${API_BASE}/api/history`)

  if (Array.isArray(data)) return data
  if (Array.isArray(data?.items)) return data.items

  return []
}