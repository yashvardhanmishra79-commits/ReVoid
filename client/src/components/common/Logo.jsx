import { Link } from 'react-router-dom'
import revoidMark from '../../assets/revoid-mark.svg'

export function Logo() {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-3 text-lg font-semibold tracking-tight text-[#F5F3FF]"
      aria-label="ReVoid home"
    >
      <img src={revoidMark} alt="" className="h-9 w-9" />
      <span>
        RE<span className="text-[#8B5CF6]">VOID</span>
      </span>
    </Link>
  )
}
