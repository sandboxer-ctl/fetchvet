import React from "react";
import {Archive,Plus,Stethoscope,UserCog} from "lucide-react";
import type {FlowStatus,Patient} from "../domain/cageside";

type PatientCardProps = {
  patient:Patient;
  variant:"whiteboard"|"sheet";
  ageLabel:string;
  overdueCount?:number;
  onOpen:()=>void;
  onStatusChange:(status:FlowStatus)=>void;
  onOtherStatusChange:(value:string)=>void;
  onEdit:()=>void;
  onScribe:()=>void;
  onArchive?:()=>void;
  onAddTreatment?:()=>void;
};

export function PatientCard({patient,variant,ageLabel,overdueCount=0,onOpen,onStatusChange,onOtherStatusChange,onEdit,onScribe,onArchive,onAddTreatment}:PatientCardProps) {
  const whiteboard=variant==="whiteboard";
  const openOnCard=whiteboard?onOpen:undefined;
  const openOnIdentity=whiteboard?undefined:onOpen;
  const handleKeyDown=(event:React.KeyboardEvent)=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();onOpen()}};
  return <div className={"patient-row glass sheet-patient-card"+(whiteboard?" whiteboard-card-parity":"")} role={whiteboard?"button":undefined} tabIndex={whiteboard?0:undefined} onClick={openOnCard} onKeyDown={whiteboard?handleKeyDown:undefined}>
    <span className="pet-info" role={whiteboard?undefined:"button"} tabIndex={whiteboard?undefined:0} aria-label={whiteboard?undefined:"Open full patient record for "+patient.name} onClick={openOnIdentity} onKeyDown={whiteboard?undefined:handleKeyDown}>
      <b className="pet-name-line"><span className="pet-name">{patient.name}</span>{overdueCount>0&&<small className="patient-overdue-count">Overdue {overdueCount}</small>}<small className="pet-owner-last">{patient.ownerLast||"Owner not entered"}</small><span className="pet-name patient-weight-name">{patient.weight?patient.weight+" "+patient.weightUnit:"—"}</span></b>
      <span className="patient-signalment"><small className="pet-age">{ageLabel||"Age unknown"}</small><span className="patient-signalment-details"> · {patient.sex||"Sex not entered"} · {patient.breedOther||patient.breed||"Breed not entered"}</span><i className={"cpr patient-card-cpr "+(patient.cpr==="DNR"?"dnr":patient.cpr==="CPR"?"yes":"unset")}>{patient.cpr==="Not established"?"CPR?":patient.cpr}</i></span>
    </span>
    <span className="pet-flags">
      <label className="whiteboard-status" onClick={event=>event.stopPropagation()}><select aria-label={"Change "+patient.name+" patient status"} value={patient.flowStatus} onChange={event=>onStatusChange(event.target.value as FlowStatus)}><option value="">Select status</option>{(["Ready for triage","Outpatient","ICU","Ready to admit","Ready for discharge","Discharged","Medical boarding","Other"] as FlowStatus[]).map(value=><option key={value}>{value}</option>)}</select>{patient.flowStatus==="Other"&&<input className="whiteboard-other-status" aria-label={"Custom status for "+patient.name} value={patient.otherStatus||""} onChange={event=>onOtherStatusChange(event.target.value)} placeholder="Enter status"/>}</label>
      <button className="patient-edit-button icon-button primary" aria-label="Edit patient" title="Edit patient" onClick={event=>{event.stopPropagation();onEdit()}}><UserCog size={14}/></button>
      <button className="whiteboard-treatment-button icon-button primary" aria-label="Physical exam" title="Physical exam" onClick={event=>{event.stopPropagation();onScribe()}}><Stethoscope size={14}/></button>
      {whiteboard?<button className="patient-archive-button icon-button primary" aria-label={"Archive "+patient.name} title="Archive patient" onClick={event=>{event.stopPropagation();onArchive?.()}}><Archive size={14}/></button>:<button className="sheet-add-treatment-button icon-button primary" aria-label="Add treatment" title="Add treatment" onClick={event=>{event.stopPropagation();onAddTreatment?.()}}><Plus size={14}/></button>}
    </span>
  </div>;
}
