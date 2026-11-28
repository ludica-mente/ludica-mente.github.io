import React, { useState } from 'react';
import { PortalIcon } from './PortalIcon';
import { ReadingMaterial, downloadReading, printReading } from '../utils/readingMaterial';
import { FavoriteButton, useText,usePortal } from './PortalPreferences';
export function ReadingActions({material, onOpen}: {material: ReadingMaterial; onOpen: () => void}) {
  const [error, setError] = useState('');
  const t=useText();const {locale}=usePortal();
  return <div style={{marginTop: 'auto', paddingTop: 8}}>
    <div className="btns" lang={locale} style={{marginTop: 0}}>
      <button type="button" className="btn sky sm" onClick={onOpen}><PortalIcon name="eye"/>{t(["Abrir","Open","Abrir"])}</button>
      <button type="button" className="btn ghost sm" onClick={() => downloadReading(material)}><PortalIcon name="download"/>{t(["Baixar","Download","Descargar"])}</button>
      <button type="button" className="btn ghost sm" onClick={() => setError(printReading(material) ? '' : t(['Permita abrir a prévia de impressão no navegador.','Allow the print preview window.','Permita abrir la vista previa de impresión.']))}><PortalIcon name="printer"/>{t(["Imprimir","Print","Imprimir"])}</button>
      <FavoriteButton material={material} />
    </div>
    {error && <p role="status" className="nota">{error}</p>}
  </div>;
}
