import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import PanelShell from '@/components/panel/PanelShell'
import { SessionProvider } from '@/lib/session'
import ConstanciaPublica from '@/pages/ConstanciaPublica'
import Home from '@/pages/Home'
import Login from '@/pages/Login'
import Afiliados from '@/pages/panel/Afiliados'
import Asistencia from '@/pages/panel/Asistencia'
import Centros from '@/pages/panel/Centros'
import Constancias from '@/pages/panel/Constancias'
import EventoDetalle from '@/pages/panel/EventoDetalle'
import Eventos from '@/pages/panel/Eventos'
import Inicio from '@/pages/panel/Inicio'
import Perfil from '@/pages/panel/Perfil'
import Regionales from '@/pages/panel/Regionales'
import Usuarios from '@/pages/panel/Usuarios'
import Team from '@/pages/Team'

export default function App() {
  return (
    <BrowserRouter>
      <SessionProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/equipo" element={<Team />} />
          <Route path="/iniciar-sesion" element={<Login />} />
          <Route path="/constancia" element={<ConstanciaPublica />} />
          <Route path="/constancia/verificar" element={<ConstanciaPublica modo="verificar" />} />
          <Route path="/panel" element={<PanelShell />}>
            <Route index element={<Inicio />} />
            <Route path="eventos" element={<Eventos />} />
            <Route path="eventos/:id" element={<EventoDetalle />} />
            <Route path="asistencia" element={<Asistencia />} />
            <Route path="constancias" element={<Constancias />} />
            <Route path="regionales" element={<Regionales />} />
            <Route path="centros" element={<Centros />} />
            <Route path="afiliados" element={<Afiliados />} />
            <Route path="usuarios" element={<Usuarios />} />
            <Route path="perfil" element={<Perfil />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </SessionProvider>
    </BrowserRouter>
  )
}
