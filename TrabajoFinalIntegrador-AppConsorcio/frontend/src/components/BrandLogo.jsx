import logo from '../assets/logo-consorcio360.jpg'
import './BrandLogo.css'

function BrandLogo({ subtitle }) {
  return (
    <div className="brand-logo">
      <div className="brand-logo-frame">
        <img
          src={logo}
          alt="Consorcio360"
          className="brand-logo-image"
        />
      </div>
      <span className="brand-logo-caption">{subtitle}</span>
    </div>
  )
}

export default BrandLogo
