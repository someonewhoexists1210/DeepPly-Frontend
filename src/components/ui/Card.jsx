export default function Card({ className = '', children }) {
  return <div className={`panel p-6 ${className}`.trim()}>{children}</div>
}