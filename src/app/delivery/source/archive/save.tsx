"use client";

import {Download,Info} from 'lucide-react';
import {useState} from 'react';
import {OneTimeLink} from '../../locked/panel';

export function ArchiveLink({name}:{name:string}) {
  const [clicked,setClicked]=useState(false);
  return <div className="archive-controls">
    <a className="gold-btn archive-download" href={`/delivery/files/${name}`} download={name} onClick={()=>setClicked(true)}>
      <Download size={21} aria-hidden="true"/><span>دانلود فایل ZIP</span>
    </a>
    {clicked && <p role="status" className="archive-note"><Info size={16}/>اگر دانلود شروع نشد، از لینک موقت زیر استفاده کنید.</p>}
    <div className="archive-alternative"><OneTimeLink sourceOnly/></div>
    <noscript><style>{`.archive-alternative{display:none}`}</style></noscript>
  </div>;
}
