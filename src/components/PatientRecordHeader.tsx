import React from "react";
import type {Patient} from "../domain/cageside";

type Props={patient:Patient;ageLabel:string;onClick:()=>void};

export function PatientRecordHeader({patient,ageLabel,onClick}:Props){
  return <button type="button" className="patient-record-header" onClick={onClick} aria-label={"View full patient information for "+patient.name}>
    <span className="patient-record-header-main">
      <span className="patient-record-header-name">{patient.name||"Patient"}</span>
      <span className="patient-record-header-owner">{patient.ownerLast||"Owner not entered"}</span>
      <span className="patient-record-header-weight">{patient.weight?patient.weight+" "+patient.weightUnit:"—"}</span>
    </span>
    <span className="patient-record-header-details">
      <span>{ageLabel||"Age unknown"}</span>
      <span>{patient.sex||"Sex not entered"}</span>
      <span>{patient.breedOther||patient.breed||"Breed not entered"}</span>
      <span className={"patient-record-header-cpr "+(patient.cpr==="DNR"?"dnr":patient.cpr==="CPR"?"yes":"unset")}>{patient.cpr==="Not established"?"CPR?":patient.cpr}</span>
    </span>
  </button>;
}
