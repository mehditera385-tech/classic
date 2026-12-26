import { notFound } from 'next/navigation';
import { artifacts } from './files';
import { DeliveryDesk } from './desk';
import './delivery.css';
import './locked/panel.css';
import './provider/handoff.css';

export const dynamic = 'force-dynamic';
export const metadata = {
  title:'تحویل و نصب سایت | کلاسیک درب',
  description:'فایل‌های راه‌اندازی و راهنمای فارسی نصب سایت کلاسیک درب',
  robots:{index:false,follow:false,nocache:true},
};

export default async function Delivery() {
  const catalog = await artifacts();
  if (!catalog) notFound();
  return <DeliveryDesk files={catalog}/>;
}
