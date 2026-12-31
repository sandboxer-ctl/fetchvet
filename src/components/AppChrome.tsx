import React from "react";
import {Archive,ClipboardList,ClipboardPenLine,ClipboardPlus,FileText,LayoutDashboard,LogOut,PawPrint,Stethoscope,UserRound} from "lucide-react";
import type {Page} from "../domain/cageside";

export function Brand({small=false}:{small?:boolean}) {
  return <div className={"brand"+(small?" brand-small":"")}><span className="brand-word">cageside</span><span className="brand-period">.</span></div>;
}

export function TopAppBar({time}:{time:string}) {
  return <header className="top-appbar"><Brand small/><div className="top-user"><span className="top-clock">{time}</span></div></header>;
}

type BottomNavigationProps = {
  page:Page;
  hasSelectedPatient:boolean;
  onWhiteboard:()=>void;
  onNewPatient:()=>void;
  onPhysicalExam:()=>void;
  onSoap:()=>void;
  onOrders:()=>void;
  onTreatments:()=>void;
  onVisitSummary:()=>void;
  onArchive:()=>void;
  onSettings:()=>void;
  onSignOut:()=>void;
};

export function BottomNavigation(props:BottomNavigationProps) {
  const {page,hasSelectedPatient,onWhiteboard,onNewPatient,onPhysicalExam,onSoap,onOrders,onTreatments,onVisitSummary,onArchive,onSettings,onSignOut}=props;
  return <nav className="bottom-icon-nav" aria-label="Main navigation">
    <button className={page==="patient"?"active":""} aria-label="CREATE PATIENT" title="CREATE PATIENT" onClick={onNewPatient}><PawPrint size={21}/><span>NEW PATIENT</span></button>
    <button className={page==="whiteboard"?"active":""} aria-label="whiteboard" title="whiteboard" onClick={onWhiteboard}><LayoutDashboard size={21}/><span>WHITEBOARD</span></button>
    <button className={page==="exam"?"active":""} aria-label="physical exam" title="physical exam" disabled={!hasSelectedPatient} onClick={onPhysicalExam}><Stethoscope size={21}/><span>PHYSICAL EXAM</span></button>
    <button className={page==="soap"?"active":""} aria-label="SOAP" title="SOAP" disabled={!hasSelectedPatient} onClick={onSoap}><ClipboardPenLine size={21}/><span>SOAP</span></button>
    <button className={page==="create"?"active":""} aria-label="dvm orders" title="dvm orders" disabled={!hasSelectedPatient} onClick={onOrders}><ClipboardPlus size={21}/><span>DVM ORDERS</span></button>
    <button className={page==="sheet"?"active":""} aria-label="TREATMENTS" title="TREATMENTS" disabled={!hasSelectedPatient} onClick={onTreatments}><Stethoscope size={21}/><span>TREATMENTS</span></button>
    <button className={page==="discharge"?"active":""} aria-label="visit summary" title="visit summary" disabled={!hasSelectedPatient} onClick={onVisitSummary}><FileText size={21}/><span>VISIT SUMMARY</span></button>
    <button className={page==="archive"?"active":""} aria-label="archive" title="archive" onClick={onArchive}><Archive size={21}/><span>ARCHIVE</span></button>
    <button type="button" className={page==="settings"?"active":""} aria-label="SETTINGS" title="SETTINGS" onClick={onSettings}><UserRound size={21}/><span>SETTINGS</span></button>
    <button aria-label="SIGN OUT" title="SIGN OUT" onClick={onSignOut}><LogOut size={21}/><span>SIGN OUT</span></button>
  </nav>;
}
