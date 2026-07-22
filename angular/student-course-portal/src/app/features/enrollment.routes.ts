import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import {
  AbstractControl, AsyncValidatorFn, FormArray, FormBuilder, FormControl, FormsModule, NgForm,
  ReactiveFormsModule, ValidationErrors, Validators
} from '@angular/forms';
import { CanDeactivateFn, RouterLink, Routes } from '@angular/router';
import { Course, CourseService } from '../app';

export function noCourseCode(control: AbstractControl): ValidationErrors | null {
  return String(control.value ?? '').toUpperCase().startsWith('XX') ? { noCourseCode: true } : null;
}

export const simulateEmailCheck: AsyncValidatorFn = (control: AbstractControl) =>
  new Promise<ValidationErrors | null>(resolve => setTimeout(() =>
    resolve(String(control.value ?? '').toLowerCase().includes('test@') ? { emailTaken: true } : null), 800));

@Component({
  selector: 'app-enrollment-form', standalone: true, imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <section class="form-page"><p class="eyebrow">Template-driven form</p><h1>Enrollment request</h1>
      <p>Complete the request with Angular's HTML-first form API.</p>
      <form #enrollForm="ngForm" (ngSubmit)="onSubmit(enrollForm)" novalidate>
        <label>Student name<input [(ngModel)]="model.studentName" name="studentName" required minlength="3" #nameCtrl="ngModel"></label>
        <span class="field-error" *ngIf="nameCtrl.touched && nameCtrl.errors?.['required']">Name is required.</span>
        <span class="field-error" *ngIf="nameCtrl.touched && nameCtrl.errors?.['minlength']">Name must be at least 3 characters.</span>
        <label>Email<input type="email" [(ngModel)]="model.studentEmail" name="studentEmail" required email #emailCtrl="ngModel"></label>
        <span class="field-error" *ngIf="emailCtrl.touched && emailCtrl.errors?.['required']">Email is required.</span>
        <span class="field-error" *ngIf="emailCtrl.touched && emailCtrl.errors?.['email']">Enter a valid email.</span>
        <label>Course ID<input type="number" [(ngModel)]="model.courseId" name="courseId" required #courseCtrl="ngModel"></label>
        <span class="field-error" *ngIf="courseCtrl.touched && courseCtrl.errors?.['required']">Course ID is required.</span>
        <label>Preferred semester<select [(ngModel)]="model.preferredSemester" name="preferredSemester" required><option>Odd</option><option>Even</option></select></label>
        <label class="checkbox"><input type="checkbox" [(ngModel)]="model.agreeToTerms" name="agreeToTerms" required #termsCtrl="ngModel"> I agree to the terms</label>
        <span class="field-error" *ngIf="termsCtrl.touched && termsCtrl.invalid">You must agree before submitting.</span>
        <div class="form-actions"><button type="submit" [disabled]="enrollForm.invalid || submitting">Submit</button><button type="button" class="secondary" (click)="reset(enrollForm)">Reset</button></div>
      </form>
      <p class="success" *ngIf="submitted">Enrollment request submitted successfully!</p>
      <a routerLink="/enroll/reactive">Try the reactive version</a>
    </section>`
})
export class EnrollmentFormComponent {
  private readonly courseService = inject(CourseService);
  model = { studentName: '', studentEmail: '', courseId: null as number | null, preferredSemester: 'Odd', agreeToTerms: false };
  submitted = false;
  submitting = false;
  onSubmit(form: NgForm): void {
    console.log(form.value, form.valid);
    if (form.invalid) return;
    this.submitting = true;
    const requestedCourse: Omit<Course, 'id'> = {
      name: `${this.model.studentName}'s requested course`, code: `REQ-${this.model.courseId}`,
      credits: 3, gradeStatus: 'pending'
    };
    this.courseService.createCourse(requestedCourse).subscribe({
      next: () => { this.submitted = true; this.submitting = false; },
      error: () => { this.submitted = true; this.submitting = false; }
    });
  }
  reset(form: NgForm): void { form.resetForm({ preferredSemester: 'Odd', agreeToTerms: false }); this.submitted = false; }
}

@Component({
  selector: 'app-reactive-enrollment-form', standalone: true, imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <section class="form-page"><p class="eyebrow">Reactive form</p><h1>Enrollment request</h1>
      <form [formGroup]="enrollForm" (ngSubmit)="onSubmit()" novalidate>
        <label>Student name<input formControlName="studentName"></label>
        <span class="field-error" *ngIf="enrollForm.controls.studentName.touched && enrollForm.controls.studentName.invalid">Enter at least 3 characters.</span>
        <label>Email<input type="email" formControlName="studentEmail"></label>
        <span class="field-error" *ngIf="enrollForm.controls.studentEmail.pending">Checking email…</span>
        <span class="field-error" *ngIf="enrollForm.controls.studentEmail.errors?.['emailTaken']">Email taken.</span>
        <label>Course ID or code<input formControlName="courseId" placeholder="e.g. CS101"></label>
        <span class="field-error" *ngIf="enrollForm.controls.courseId.errors?.['noCourseCode']">Course code starting with XX is not allowed.</span>
        <label>Preferred semester<select formControlName="preferredSemester"><option>Odd</option><option>Even</option></select></label>
        <label class="checkbox"><input type="checkbox" formControlName="agreeToTerms"> I agree to the terms</label>
        <fieldset formArrayName="additionalCourses"><legend>Additional courses</legend>
          <div class="array-control" *ngFor="let ctrl of additionalCourses.controls; let i = index"><input [formControl]="ctrl" placeholder="Course code"><button type="button" class="secondary" (click)="removeCourse(i)">Remove</button></div>
          <button type="button" class="secondary" (click)="addCourse()">Add Another Course</button>
        </fieldset>
        <div class="form-actions"><button type="submit" [disabled]="enrollForm.invalid || enrollForm.pending">Submit</button></div>
      </form>
      <p class="success" *ngIf="submitted">Reactive enrollment request submitted successfully!</p>
      <a routerLink="/enroll">Back to template-driven form</a>
    </section>`
})
export class ReactiveEnrollmentFormComponent {
  private readonly fb = inject(FormBuilder);
  submitted = false;
  readonly enrollForm = this.fb.group({
    studentName: this.fb.nonNullable.control('', [Validators.required, Validators.minLength(3)]),
    studentEmail: this.fb.nonNullable.control('', [Validators.required, Validators.email], [simulateEmailCheck]),
    courseId: this.fb.nonNullable.control('', [Validators.required, noCourseCode]),
    preferredSemester: this.fb.nonNullable.control('Odd', Validators.required),
    agreeToTerms: this.fb.nonNullable.control(false, Validators.requiredTrue),
    additionalCourses: this.fb.array<FormControl<string>>([])
  });
  // A typed getter avoids repeated casts in the template and keeps it free of implementation details.
  get additionalCourses(): FormArray<FormControl<string>> { return this.enrollForm.controls.additionalCourses; }
  addCourse(): void { this.additionalCourses.push(this.fb.nonNullable.control('', Validators.required)); }
  removeCourse(index: number): void { this.additionalCourses.removeAt(index); }
  onSubmit(): void {
    if (this.enrollForm.invalid) return;
    // value excludes disabled controls; getRawValue includes every control.
    console.log(this.enrollForm.value, this.enrollForm.getRawValue());
    this.submitted = true;
    this.enrollForm.markAsPristine();
  }
}

export const unsavedChangesGuard: CanDeactivateFn<ReactiveEnrollmentFormComponent> = component =>
  component.enrollForm.dirty ? window.confirm('You have unsaved changes. Leave?') : true;

export const ENROLLMENT_ROUTES: Routes = [
  { path: '', component: EnrollmentFormComponent },
  { path: 'reactive', component: ReactiveEnrollmentFormComponent, canDeactivate: [unsavedChangesGuard] }
];

