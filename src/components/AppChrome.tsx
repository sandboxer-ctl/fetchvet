import React from "react";
import {Archive,ClipboardPenLine,ClipboardPlus,FileText,LayoutDashboard,LogOut,NotebookText,PawPrint,Stethoscope,UserRound} from "lucide-react";
import type {Page} from "../domain/cageside";

export function Brand({small=false}:{small?:boolean}) {
  return <div className={"brand"+(small?" brand-small":"")}><span className="brand-word">cageside</span><span className="brand-period">.</span></div>;
}

export function TopAppBar({time,date}:{time:string;date:string}) {
  return <header className="top-appbar"><Brand small/><div className="top-user"><span className="top-date">{date}</span><span className="top-clock">{time}</span></div></header>;
}

type BottomNavigationProps = {
  page:Page;
  hasSelectedPatient:boolean;
  onWhiteboard:()=>void;
  onNewPatient:()=>void;
  onSoap:()=>void;
  onOrders:()=>void;
  onTreatments:()=>void;
  onVisitSummary:()=>void;
  onNotes:()=>void;
  onArchive:()=>void;
  onSettings:()=>void;
  onSignOut:()=>void;
};

export function BottomNavigation(props:BottomNavigationProps) {
  const {page,hasSelectedPatient,onWhiteboard,onNewPatient,onSoap,onOrders,onTreatments,onVisitSummary,onNotes,onArchive,onSettings,onSignOut}=props;
  return <nav className="bottom-icon-nav" aria-label="Main navigation">
    <button className={page==="patient"?"active":""} aria-label="CREATE PATIENT" title="CREATE PATIENT" onClick={onNewPatient}><PawPrint size={40} className="bottom-nav-glyph"/><span>NEW PATIENT</span></button>
    <button className={page==="whiteboard"?"active":""} aria-label="whiteboard" title="whiteboard" onClick={onWhiteboard}><LayoutDashboard size={40} className="bottom-nav-glyph"/><span>WHITEBOARD</span></button>
    <button className={page==="soap"?"active":""} aria-label="SOAP" title="SOAP" disabled={!hasSelectedPatient} onClick={onSoap}><ClipboardPenLine size={40} className="bottom-nav-glyph"/><span>SOAP</span></button>
    <button className={page==="create"?"active":""} aria-label="dvm orders" title="dvm orders" disabled={!hasSelectedPatient} onClick={onOrders}><ClipboardPlus size={40} className="bottom-nav-glyph"/><span>DVM ORDERS</span></button>
    <button className={page==="sheet"?"active":""} aria-label="TREATMENTS" title="TREATMENTS" disabled={!hasSelectedPatient} onClick={onTreatments}><Stethoscope size={40} className="bottom-nav-glyph"/><span>TREATMENTS</span></button>
    <button className={page==="discharge"?"active":""} aria-label="visit summary" title="visit summary" disabled={!hasSelectedPatient} onClick={onVisitSummary}><FileText size={40} className="bottom-nav-glyph"/><span>VISIT SUMMARY</span></button>
    <button className={page==="notes"?"active":""} aria-label="notes" title="notes" disabled={!hasSelectedPatient} onClick={onNotes}><NotebookText size={40} className="bottom-nav-glyph"/><span>NOTES</span></button>
    <button className={page==="archive"?"active":""} aria-label="archive" title="archive" onClick={onArchive}><Archive size={40} className="bottom-nav-glyph"/><span>ARCHIVE</span></button>
    <button type="button" className={page==="settings"?"active":""} aria-label="SETTINGS" title="SETTINGS" onClick={onSettings}><UserRound size={40} className="bottom-nav-glyph"/><span>SETTINGS</span></button>
    <button aria-label="SIGN OUT" title="SIGN OUT" onClick={onSignOut}><LogOut size={40} className="bottom-nav-glyph"/><span>SIGN OUT</span></button>
  </nav>;
}
