type RequestType = 'medicalreport' | 'companion' | 'hospitalization';

const requestTypesById: Partial<Record<number, RequestType>> = {
  1: 'medicalreport',
  6: 'companion',
  7: 'hospitalization',
};

export function resolveRequestType(type: any, id: number): RequestType | undefined {
  const labels = [
    type?.typeCode,
    type?.requestTypeCode,
    type?.code,
    type?.requestTypeName,
    type?.requestTypeNameAr,
    type?.requestTypeNameArabic,
  ];

  for (const label of labels) {
    const name = String(label ?? '')
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^\p{L}\p{N}]/gu, '');

    if (name.includes('medicalreport') || /تقرير(?:ال)?طبي|تقارير(?:ال)?طبي/.test(name)) {
      return 'medicalreport';
    }
    if (name.includes('companion') || name.includes('مرافق')) {
      return 'companion';
    }
    if (/hospitali[sz]ation|تنويم/.test(name)) {
      return 'hospitalization';
    }
  }

  return requestTypesById[id];
}

export function getMedicalReportTypeOptions(response: any): any[] | undefined {
  if (Array.isArray(response)) {
    return response;
  }
  if (!response?.status && !response?.isSuccess) {
    return undefined;
  }

  const data = response.data;
  const options = Array.isArray(data) ? data : data?.items ?? data?.medicalReportTypes ?? data?.data;
  return Array.isArray(options) ? options : [];
}

export function getMedicalReportTypeId(type: any): string | number | undefined {
  return type.medicalReportTypeId ?? type.medicalReportTypeID ?? type.reportTypeId ?? type.id ?? type.code;
}

export function getMedicalReportTypeName(type: any, isArabic: boolean, fallback?: string): string {
  if (isArabic) {
    const arabicName =
      type.medicalReportTypeNameAr ||
      type.medicalReportTypeNameArabic ||
      type.reportTypeNameAr ||
      type.nameAr ||
      type.arabicName;
    if (arabicName) {
      return arabicName;
    }
  }

  return (
    type.medicalReportTypeName ??
    type.reportTypeName ??
    type.name ??
    type.description ??
    fallback ??
    String(getMedicalReportTypeId(type) ?? '')
  );
}
