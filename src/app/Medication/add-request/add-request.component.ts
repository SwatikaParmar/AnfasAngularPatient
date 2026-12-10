import { Location } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';
import { Subscription } from 'rxjs';
import { ContentService } from 'src/app/shared/services/content.service';
import { LanguageSwitcherServiceService } from 'src/app/shared/services/language-switcher.service.service';
import {
  getMedicalReportTypeId,
  getMedicalReportTypeName,
  getMedicalReportTypeOptions,
  resolveRequestType,
} from '../request-types';

const requestTypeLabelKeys = {
  medicalreport: 'REQUEST_TYPE_MEDICAL_REPORT',
  companion: 'REQUEST_TYPE_COMPANION',
  hospitalization: 'REQUEST_TYPE_HOSPITALIZATION',
};

@Component({
  selector: 'app-add-request',
  templateUrl: './add-request.component.html',
  styleUrls: ['./add-request.component.css'],
  standalone: false,
})
export class AddRequestComponent implements OnInit, OnDestroy {
  requestForm!: FormGroup;
  submitted = false;
  id: string | null = null;
  requestTypeList: any[] = [];
  medicalReportTypeList: any[] = [];
  readonly getMedicalReportTypeId = getMedicalReportTypeId;
  private medicalReportTypesRequested = false;
  selectedRequestType = '';
  showDescription = false;
  showMedicalReportFields = false;
  currentLanguage = 'en';
  private languageSubscription?: Subscription;

  get isArabicLanguage(): boolean {
    return this.currentLanguage.toLowerCase().startsWith('ar');
  }

  constructor(
    private toaster: ToastrService,
    private spinner: NgxSpinnerService,
    private content: ContentService,
    private router: Router,
    private route: ActivatedRoute,
    private formBuilder: FormBuilder,
    private location: Location,
    private languageService: LanguageSwitcherServiceService,
    private translate: TranslateService
  ) {}

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id');
    this.languageSubscription = this.languageService.language$.subscribe((language) => {
      this.currentLanguage = language;
    });
    this.initializeForm();
    this.getRequestType();

    if (this.id) {
      this.getRequestDetails(Number(this.id));
    }
  }

  ngOnDestroy(): void {
    this.languageSubscription?.unsubscribe();
  }

  initializeForm(): void {
    this.requestForm = this.formBuilder.group({
      username: [localStorage.getItem('mrn') || '', Validators.required],
      requestTypeId: ['', Validators.required],
      discretion: [''],
      companionName: [''],
      companionNationalId: [''],
      phoneNumber: [''],
      dob: [''],
      medicalReportTypeId: [''],
      applicantName: [''],
      relationshipToPatient: [''],
      reportPurpose: [''],
      description: [''],
      declarationAcceptance: [false],
    });
  }

  getRequestDetails(id: number): void {
    const mrn = localStorage.getItem('mrn') || '';

    this.content.requestDetail(id, mrn).subscribe((response: any) => {
      if (response?.status || response?.isSuccess) {
        const request = response.data;
        const description = request.discretion ?? request.description ?? '';
        this.requestForm.patchValue({
          requestTypeId: request.requestTypeId ?? request.requestTypeID,
          discretion: description,
          companionName: request.companionName,
          companionNationalId: request.companionNationalId,
          phoneNumber: request.phoneNumber,
          dob: request.dob,
          medicalReportTypeId:
            request.medicalReportTypeId ?? request.medicalReportTypeID ?? '',
          applicantName: request.applicantName ?? '',
          relationshipToPatient: request.relationshipToPatient ?? '',
          reportPurpose: request.reportPurpose ?? '',
          description,
          declarationAcceptance:
            request.isDeclarationAccepted ??
            request.declarationAcceptance ??
            request.declarationAccepted ??
            false,
        });

        this.onRequestTypeChange();
      }
    });
  }

  get f() {
    return this.requestForm.controls;
  }

  backClicked(): void {
    this.location.back();
  }

  getRequestType(): void {
    const mrn = localStorage.getItem('mrn') || '';
    this.content.getRequestType(mrn).subscribe((response: any) => {
      if (response?.status || response?.isSuccess) {
        const data = response.data ?? [];
        this.requestTypeList = Array.isArray(data) ? data : data.items ?? [];
        // Re-evaluate an edit form if the request types arrived after its details.
        if (this.requestForm.get('requestTypeId')?.value) {
          this.onRequestTypeChange();
        }
      }
    });
  }

  getMedicalReportTypes(): void {
    if (this.medicalReportTypesRequested) {
      return;
    }

    this.medicalReportTypesRequested = true;
    this.content.getMedicalReportTypes().subscribe({
      next: (response: any) => {
        const options = getMedicalReportTypeOptions(response);
        if (options) {
          this.medicalReportTypeList = options;
        } else {
          this.medicalReportTypesRequested = false;
          this.showError('MEDICAL_REPORT_TYPES_LOAD_FAILED', response?.message);
        }
      },
      error: () => {
        this.medicalReportTypesRequested = false;
        this.showError('MEDICAL_REPORT_TYPES_LOAD_FAILED');
      },
    });
  }

  onRequestTypeChange(): void {
    const selectedId = Number(this.requestForm.get('requestTypeId')?.value);
    const selectedType = this.requestTypeList.find(
      (type) => Number(type.requestTypeID ?? type.requestTypeId) === selectedId
    );
    const requestType = resolveRequestType(selectedType, selectedId);
    this.selectedRequestType = requestType ?? '';
    this.showMedicalReportFields = requestType === 'medicalreport';
    this.showDescription = requestType === 'companion' || requestType === 'hospitalization';

    const conditionalFields = [
      'discretion',
      'companionName',
      'companionNationalId',
      'phoneNumber',
      'dob',
      'medicalReportTypeId',
      'applicantName',
      'relationshipToPatient',
      'reportPurpose',
      'description',
      'declarationAcceptance',
    ];
    conditionalFields.forEach((field) => {
      this.requestForm.get(field)?.clearValidators();
    });

    if (this.showMedicalReportFields) {
      this.getMedicalReportTypes();
      [
        'medicalReportTypeId',
        'applicantName',
        'relationshipToPatient',
        'reportPurpose',
        'description',
      ].forEach((field) => {
        this.requestForm.get(field)?.setValidators([Validators.required]);
      });
      this.requestForm
        .get('declarationAcceptance')
        ?.setValidators([Validators.requiredTrue]);
    } else if (requestType === 'companion') {
      ['discretion', 'companionName', 'companionNationalId', 'phoneNumber', 'dob'].forEach(
        (field) => {
          this.requestForm.get(field)?.setValidators([Validators.required]);
        }
      );
    } else if (this.showDescription) {
      this.requestForm.get('discretion')?.setValidators([Validators.required]);
    }

    conditionalFields.forEach((field) => {
      this.requestForm.get(field)?.updateValueAndValidity({ emitEvent: false });
    });
    this.requestForm.updateValueAndValidity({ emitEvent: false });
  }

  getRequestTypeName(type: any): string {
    if (this.isArabicLanguage) {
      const arabicName = type.requestTypeNameAr || type.requestTypeNameArabic;
      if (arabicName) {
        return arabicName;
      }

      const id = Number(type.requestTypeID ?? type.requestTypeId);
      const requestType = resolveRequestType(type, id);
      if (requestType) {
        return this.translate.instant(requestTypeLabelKeys[requestType]);
      }
    }

    return type.requestTypeName ?? '';
  }

  getMedicalReportTypeName(type: any): string {
    return getMedicalReportTypeName(type, this.isArabicLanguage);
  }

  private showError(translationKey: string, message?: unknown): void {
    if (
      typeof message === 'string' &&
      message.trim() &&
      (!this.isArabicLanguage || /\p{Script=Arabic}/u.test(message))
    ) {
      this.toaster.error(message);
      return;
    }

    this.toaster.error(this.translate.instant(translationKey));
  }

  onSubmit(): void {
    this.submitted = true;

    if (this.requestForm.invalid) {
      Object.keys(this.requestForm.controls).forEach((key) => {
        const control = this.requestForm.get(key);
        control?.markAsTouched();
        control?.updateValueAndValidity();
      });
      return;
    }

    this.spinner.show();

    const formValue = this.requestForm.value;
    const isCompanion = this.selectedRequestType === 'companion';
    const isMedicalReport = this.showMedicalReportFields;
    const requestData = {
      id: this.id ? Number(this.id) : 0,
      username: localStorage.getItem('mrn'),
      requestTypeId: Number(formValue.requestTypeId),
      discretion: isMedicalReport ? formValue.description : formValue.discretion,
      companionName: isCompanion ? formValue.companionName : null,
      companionNationalId: isCompanion ? formValue.companionNationalId : null,
      phoneNumber: isCompanion ? formValue.phoneNumber : null,
      dob: isCompanion ? formValue.dob : null,
      medicalReportTypeId: isMedicalReport ? formValue.medicalReportTypeId : null,
      applicantName: isMedicalReport ? formValue.applicantName : null,
      relationshipToPatient: isMedicalReport ? formValue.relationshipToPatient : null,
      reportPurpose: isMedicalReport ? formValue.reportPurpose : null,
      isDeclarationAccepted: isMedicalReport && formValue.declarationAcceptance,
    };

    this.content.addRequest(requestData).subscribe({
      next: (response: any) => {
        this.spinner.hide();

        if (response?.status || response?.isSuccess) {
          this.toaster.success(this.translate.instant(this.id ? 'REQUEST_UPDATED' : 'REQUEST_ADDED'));
          this.router.navigate(['/request-list']);
        } else {
          this.showError('REQUEST_SAVE_FAILED', response?.message);
        }
      },
      error: (err) => {
        this.spinner.hide();
        this.showError('REQUEST_SAVE_FAILED', err?.error?.message || err?.message);
      },
    });
  }
}
