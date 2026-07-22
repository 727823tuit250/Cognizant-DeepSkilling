import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse, HttpInterceptorFn, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  Component, DestroyRef, Directive, ElementRef, EventEmitter, HostListener, Injectable, Input, OnChanges,
  OnDestroy, OnInit, Output, Pipe, PipeTransform, Renderer2, SimpleChanges, inject
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, CanActivateFn, Router, RouterLink, RouterLinkActive, RouterOutlet, Routes, provideRouter } from '@angular/router';
import { Actions, createEffect, ofType, provideEffects } from '@ngrx/effects';
import { createAction, createFeatureSelector, createReducer, createSelector, on, props, provideStore, Store } from '@ngrx/store';
import { provideStoreDevtools } from '@ngrx/store-devtools';
import { BehaviorSubject, Observable, catchError, forkJoin, map, of, retry, switchMap, tap, throwError, finalize } from 'rxjs';

/** The strongly typed model introduced in Hands-On 6. */
export interface Course {
  id: number;
  name: string;
  code: string;
  credits: number | null;
  gradeStatus: 'passed' | 'failed' | 'pending';
}

export interface Student { id: number; name: string; email: string; }
export interface Enrollment { id: number; studentId: number; courseId: number; }

const API_URL = 'http://localhost:3000';
export const FALLBACK_COURSES: Course[] = [
  { id: 1, name: 'Data Structures', code: 'CS101', credits: 4, gradeStatus: 'passed' },
  { id: 2, name: 'Angular Fundamentals', code: 'WEB220', credits: 3, gradeStatus: 'pending' },
  { id: 3, name: 'Database Systems', code: 'DB310', credits: 4, gradeStatus: 'failed' },
  { id: 4, name: 'Cloud Computing', code: 'CL405', credits: 3, gradeStatus: 'pending' },
  { id: 5, name: 'Software Testing', code: 'QA250', credits: 2, gradeStatus: 'passed' }
];

@Injectable({ providedIn: 'root' })
export class LoadingService {
  readonly isLoading$ = new BehaviorSubject(false);
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  readonly message$ = new BehaviorSubject<string | null>(null);
  show(message: string): void { this.message$.next(message); }
  clear(): void { this.message$.next(null); }
}

/** Root-provided singleton service. HTTP methods implement Hands-On 8. */
@Injectable({ providedIn: 'root' })
export class CourseService {
  private readonly http = inject(HttpClient);
  private cachedCourses = [...FALLBACK_COURSES];

  getCourses(): Observable<Course[]> {
    return this.http.get<Course[]>(`${API_URL}/courses`).pipe(
      // map transforms data; it is intentionally not used for logging side effects.
      map(courses => courses.filter(course => (course.credits ?? 0) > 0)),
      tap(courses => { this.cachedCourses = courses; console.log('Courses loaded:', courses.length); }),
      retry({ count: 2, delay: 250 }),
      catchError(error => {
        console.error(error);
        return throwError(() => new Error('Failed to load courses. Please try again.'));
      })
    );
  }

  getCourseById(id: number): Observable<Course> {
    return this.http.get<Course>(`${API_URL}/courses/${id}`);
  }

  getCourseByIdSnapshot(id: number): Course | undefined {
    return this.cachedCourses.find(course => course.id === id);
  }

  /** Keeps Hands-On 6's synchronous shared-data method available. */
  addCourse(course: Course): void {
    this.cachedCourses = [...this.cachedCourses, course];
  }

  createCourse(course: Omit<Course, 'id'>): Observable<Course> {
    return this.http.post<Course>(`${API_URL}/courses`, course).pipe(tap(created => this.addCourse(created)));
  }

  updateCourse(course: Course): Observable<Course> {
    return this.http.put<Course>(`${API_URL}/courses/${course.id}`, course).pipe(
      tap(updated => this.cachedCourses = this.cachedCourses.map(c => c.id === updated.id ? updated : c))
    );
  }

  deleteCourse(id: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/courses/${id}`).pipe(
      tap(() => this.cachedCourses = this.cachedCourses.filter(course => course.id !== id))
    );
  }

  /** switchMap cancels the previous student lookup when a newer course selection arrives. */
  getStudentsByCourse(courseId: number): Observable<Student[]> {
    return this.http.get<Enrollment[]>(`${API_URL}/enrollments?courseId=${courseId}`).pipe(
      switchMap(enrollments => enrollments.length
        ? forkJoin(enrollments.map(enrollment => this.http.get<Student>(`${API_URL}/students/${enrollment.studentId}`)))
        : of([])
      )
    );
  }
}

/** Demonstrates service-to-service DI and a shared enrollment store. */
@Injectable({ providedIn: 'root' })
export class EnrollmentService {
  private readonly courses = inject(CourseService);
  private enrolledCourseIds: number[] = [];

  enroll(courseId: number): void {
    if (!this.enrolledCourseIds.includes(courseId)) this.enrolledCourseIds = [...this.enrolledCourseIds, courseId];
  }
  unenroll(courseId: number): void {
    this.enrolledCourseIds = this.enrolledCourseIds.filter(id => id !== courseId);
  }
  toggle(courseId: number): void { this.isEnrolled(courseId) ? this.unenroll(courseId) : this.enroll(courseId); }
  isEnrolled(courseId: number): boolean { return this.enrolledCourseIds.includes(courseId); }
  getEnrolledCourses(): Course[] {
    return this.enrolledCourseIds
      .map(id => this.courses.getCourseByIdSnapshot(id))
      .filter((course): course is Course => course !== undefined);
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService { isLoggedIn = true; }

/** The root-scoped auth service is checked before guarded routes are activated. */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.isLoggedIn || inject(Router).createUrlTree(['/']);
};

/** All requests receive a mock token so it is visible in DevTools request headers. */
export const authInterceptor: HttpInterceptorFn = (request, next) =>
  next(request.clone({ setHeaders: { Authorization: 'Bearer mock-token-12345' } }));

/** Central HTTP error feedback; callers still receive the error after it is reported. */
export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  const router = inject(Router);
  const notifications = inject(NotificationService);
  return next(request).pipe(catchError((error: HttpErrorResponse) => {
    if (error.status === 401) {
      notifications.show('Your session has expired.');
      void router.navigateByUrl('/');
    } else if (error.status >= 500) {
      notifications.show('The server could not complete the request.');
    }
    return throwError(() => error);
  }));
};

/** finalize runs for both successful and failed requests, so the spinner never gets stuck. */
export const loadingInterceptor: HttpInterceptorFn = (request, next) => {
  const loading = inject(LoadingService);
  loading.isLoading$.next(true);
  return next(request).pipe(finalize(() => loading.isLoading$.next(false)));
};

// Hands-On 9: actions, reducer, selectors, and effect for course state.
export interface CourseState { courses: Course[]; loading: boolean; error: string | null; }
export const initialCourseState: CourseState = { courses: [], loading: false, error: null };
export const loadCourses = createAction('[Course] Load Courses');
export const loadCoursesSuccess = createAction('[Course] Load Courses Success', props<{ courses: Course[] }>());
export const loadCoursesFailure = createAction('[Course] Load Courses Failure', props<{ error: string }>());
export const courseReducer = createReducer(
  initialCourseState,
  on(loadCourses, state => ({ ...state, loading: true, error: null })),
  on(loadCoursesSuccess, (state, { courses }) => ({ ...state, courses, loading: false })),
  on(loadCoursesFailure, (state, { error }) => ({ ...state, error, loading: false }))
);
export const selectCourseState = createFeatureSelector<CourseState>('course');
export const selectAllCourses = createSelector(selectCourseState, state => state.courses);
export const selectCoursesLoading = createSelector(selectCourseState, state => state.loading);
export const selectCoursesError = createSelector(selectCourseState, state => state.error);

export interface EnrollmentState { enrolledCourseIds: number[]; }
export const initialEnrollmentState: EnrollmentState = { enrolledCourseIds: [] };
export const enrollInCourse = createAction('[Enrollment] Enroll In Course', props<{ courseId: number }>());
export const unenrollFromCourse = createAction('[Enrollment] Unenroll From Course', props<{ courseId: number }>());
export const setEnrolledCourses = createAction('[Enrollment] Set Enrolled Courses', props<{ courseIds: number[] }>());
export const enrollmentReducer = createReducer(
  initialEnrollmentState,
  on(enrollInCourse, (state, { courseId }) => state.enrolledCourseIds.includes(courseId) ? state : ({ ...state, enrolledCourseIds: [...state.enrolledCourseIds, courseId] })),
  on(unenrollFromCourse, (state, { courseId }) => ({ ...state, enrolledCourseIds: state.enrolledCourseIds.filter(id => id !== courseId) })),
  on(setEnrolledCourses, (state, { courseIds }) => ({ ...state, enrolledCourseIds: courseIds }))
);
export const selectEnrollmentState = createFeatureSelector<EnrollmentState>('enrollment');
export const selectEnrolledIds = createSelector(selectEnrollmentState, state => state.enrolledCourseIds);
export const selectEnrolledCourses = createSelector(selectAllCourses, selectEnrolledIds,
  (courses, ids) => courses.filter(course => ids.includes(course.id)));

@Injectable()
export class CourseEffects {
  private readonly actions$ = inject(Actions);
  private readonly courseService = inject(CourseService);
  readonly loadCourses$ = createEffect(() => this.actions$.pipe(
    ofType(loadCourses),
    switchMap(() => this.courseService.getCourses().pipe(
      map(courses => loadCoursesSuccess({ courses })),
      catchError(error => of(loadCoursesFailure({ error: error.message })))
    ))
  ));
}

@Directive({ selector: '[appHighlight]', standalone: true })
export class HighlightDirective {
  @Input() appHighlight = 'yellow';
  private readonly element = inject(ElementRef<HTMLElement>);
  private readonly renderer = inject(Renderer2);
  @HostListener('mouseenter') onMouseEnter(): void { this.renderer.setStyle(this.element.nativeElement, 'backgroundColor', this.appHighlight); }
  @HostListener('mouseleave') onMouseLeave(): void { this.renderer.removeStyle(this.element.nativeElement, 'backgroundColor'); }
}

@Pipe({ name: 'creditLabel', standalone: true })
export class CreditLabelPipe implements PipeTransform {
  transform(credits: number | null | undefined): string {
    if (!credits) return 'No Credits';
    return credits === 1 ? '1 Credit' : `${credits} Credits`;
  }
}

@Component({
  selector: 'app-header', standalone: true, imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="topbar"><a class="brand" routerLink="/">Student Course Portal</a>
      <nav aria-label="Main navigation">
        <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{exact:true}">Home</a>
        <a routerLink="/courses" routerLinkActive="active">Courses</a>
        <a routerLink="/profile" routerLinkActive="active">Profile</a>
        <a routerLink="/enroll" routerLinkActive="active">Enroll</a>
      </nav>
    </header>`
})
export class HeaderComponent {}

@Component({
  selector: 'app-course-summary-widget', standalone: true, imports: [CommonModule],
  template: `<aside class="summary"><strong>Shared course count:</strong> {{ count }}</aside>`
})
export class CourseSummaryWidgetComponent implements OnInit {
  private readonly courses = inject(CourseService);
  private readonly destroyRef = inject(DestroyRef);
  count = 0;
  ngOnInit(): void { this.courses.getCourses().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: courses => this.count = courses.length }); }
}

@Component({
  selector: 'app-home', standalone: true, imports: [CommonModule, FormsModule, RouterLink, CourseSummaryWidgetComponent],
  template: `
    <section class="hero">
      <p class="eyebrow">Learn. Enroll. Grow.</p><h1>{{ portalName }}</h1>
      <p>Browse courses, manage enrollments, and track your academic progress in one place.</p>
      <div class="stats"><div><b>{{ courseCount }}</b><span>Courses Available</span></div><div><b>3</b><span>Enrolled</span></div><div><b>3.8</b><span>GPA</span></div></div>
      <button type="button" [disabled]="!isPortalActive" (click)="onEnrollClick()">Enroll Now</button>
      <p class="success" *ngIf="message">{{ message }}</p>
    </section>
    <section class="panel"><label for="course-search">Search courses</label>
      <!-- [property] is one-way component-to-DOM; [(ngModel)] is two-way DOM-and-component binding. -->
      <input id="course-search" [(ngModel)]="searchTerm" placeholder="Try Angular"><p>Searching for: {{ searchTerm }}</p>
      <a class="link-button" [routerLink]="['/courses']" [queryParams]="{search: searchTerm || null}">Search course catalogue</a>
    </section>
    <app-course-summary-widget />`
})
export class HomeComponent implements OnInit, OnDestroy {
  private readonly courses = inject(CourseService);
  private readonly destroyRef = inject(DestroyRef);
  portalName = 'Student Course Portal';
  isPortalActive = true;
  message = '';
  searchTerm = '';
  courseCount = 12;
  ngOnInit(): void {
    this.courses.getCourses().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: courses => { this.courseCount = courses.length; console.log('HomeComponent initialised - courses loaded'); },
      error: () => console.log('HomeComponent initialised - using displayed course count')
    });
  }
  ngOnDestroy(): void { console.log('HomeComponent destroyed'); }
  onEnrollClick(): void { this.message = 'Enrollment opened!'; }
}

@Component({
  selector: 'app-course-card', standalone: true, imports: [CommonModule, CreditLabelPipe],
  template: `
    <article class="course-card" [ngClass]="cardClasses" [ngStyle]="{borderLeftColor: statusColor}" (click)="courseSelected.emit(course.id)">
      <div class="course-card__title"><div><p class="eyebrow">{{ course.code }}</p><h3>{{ course.name }}</h3></div>
        <span [ngSwitch]="course.gradeStatus" class="badge"><span *ngSwitchCase="'passed'">Passed</span><span *ngSwitchCase="'failed'">Failed</span><span *ngSwitchDefault>Pending</span></span>
      </div>
      <p>{{ course.credits | creditLabel }}</p>
      <p *ngIf="isExpanded">This course builds practical skills for your programme.</p>
      <div class="card-actions">
        <button type="button" (click)="toggleEnrollment($event)">{{ enrollment.isEnrolled(course.id) ? 'Unenroll' : 'Enroll' }}</button>
        <button type="button" class="secondary" (click)="toggleDetails($event)">{{ isExpanded ? 'Hide Details' : 'Show Details' }}</button>
      </div>
    </article>`
})
export class CourseCardComponent implements OnChanges {
  @Input() course: Course = FALLBACK_COURSES[0];
  @Output() readonly enrollRequested = new EventEmitter<number>();
  @Output() readonly courseSelected = new EventEmitter<number>();
  readonly enrollment = inject(EnrollmentService);
  private readonly store = inject(Store);
  isExpanded = false;
  get cardClasses(): Record<string, boolean> {
    // A getter keeps the template readable as conditional styling grows.
    return { 'card--enrolled': this.enrollment.isEnrolled(this.course.id), 'card--full': (this.course.credits ?? 0) >= 4, expanded: this.isExpanded };
  }
  get statusColor(): string { return this.course.gradeStatus === 'passed' ? '#18864b' : this.course.gradeStatus === 'failed' ? '#c72c41' : '#718096'; }
  ngOnChanges(changes: SimpleChanges): void { if (changes['course']) console.log('Course input changed:', changes['course'].previousValue, changes['course'].currentValue); }
  toggleEnrollment(event: MouseEvent): void {
    event.stopPropagation();
    const enrolled = this.enrollment.isEnrolled(this.course.id);
    this.enrollment.toggle(this.course.id);
    this.store.dispatch(enrolled ? unenrollFromCourse({ courseId: this.course.id }) : enrollInCourse({ courseId: this.course.id }));
    this.enrollRequested.emit(this.course.id);
  }
  toggleDetails(event: MouseEvent): void { event.stopPropagation(); this.isExpanded = !this.isExpanded; }
}

@Component({
  selector: 'app-course-list', standalone: true, imports: [CommonModule, FormsModule, CourseCardComponent, HighlightDirective],
  template: `
    <section class="page-heading"><div><p class="eyebrow">Course catalogue</p><h1>Find your next course</h1></div>
      <form (submit)="search($event)"><label for="catalogue-search">Search</label><input id="catalogue-search" [(ngModel)]="searchTerm" name="searchTerm"><button>Update URL</button></form>
    </section>
    <p class="loading" *ngIf="loading$ | async">Loading courses...</p>
    <p class="error" *ngIf="error$ | async as error">{{ error }}</p>
    <ng-container *ngIf="courses$ | async as courses">
      <section class="course-grid" *ngIf="courses.length; else noCourses">
        <!-- trackBy preserves existing card DOM nodes when the list changes. -->
        <app-course-card *ngFor="let course of courses; trackBy: trackByCourseId" appHighlight="lightblue" [course]="course"
          (enrollRequested)="onEnroll($event)" (courseSelected)="openCourse($event)" />
      </section>
      <p *ngIf="selectedCourseId" class="success">Selected course ID: {{ selectedCourseId }}</p>
    </ng-container>
    <ng-template #noCourses><p>No courses available.</p></ng-template>`
})
export class CourseListComponent implements OnInit {
  private readonly store = inject(Store);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly courses$ = this.store.select(selectAllCourses);
  readonly loading$ = this.store.select(selectCoursesLoading);
  readonly error$ = this.store.select(selectCoursesError);
  selectedCourseId: number | null = null;
  searchTerm = '';
  ngOnInit(): void {
    this.searchTerm = this.route.snapshot.queryParamMap.get('search') ?? '';
    this.store.dispatch(loadCourses());
  }
  trackByCourseId(_index: number, course: Course): number { return course.id; }
  onEnroll(courseId: number): void { this.selectedCourseId = courseId; console.log('Enrolling in course: ' + courseId); }
  openCourse(courseId: number): void { void this.router.navigate(['courses', courseId]); }
  search(event: SubmitEvent): void { event.preventDefault(); void this.router.navigate(['courses'], { queryParams: { search: this.searchTerm || null } }); }
}

@Component({ selector: 'app-courses-layout', standalone: true, imports: [RouterOutlet], template: `<router-outlet />` })
export class CoursesLayoutComponent {}

@Component({
  selector: 'app-course-detail', standalone: true, imports: [CommonModule],
  template: `<section class="panel" *ngIf="course; else missing"><p class="eyebrow">{{ course.code }}</p><h1>{{ course.name }}</h1><p>{{ course.credits | number }} credits · {{ course.gradeStatus }}</p></section><ng-template #missing><p class="error">Course not found.</p></ng-template>`
})
export class CourseDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly courses = inject(CourseService);
  course?: Course;
  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.courses.getCourseById(id).subscribe({ next: course => this.course = course, error: () => this.course = this.courses.getCourseByIdSnapshot(id) });
  }
}

@Component({
  selector: 'app-student-profile', standalone: true, imports: [CommonModule],
  template: `<section class="panel"><p class="eyebrow">Student profile</p><h1>Aarav Patel</h1><p>aarav@example.edu</p><h2>My enrolled courses</h2><ul><li *ngFor="let course of enrolledCourses">{{ course.name }} ({{ course.code }})</li><li *ngIf="!enrolledCourses.length">No courses enrolled yet.</li></ul></section>`
})
export class StudentProfileComponent implements OnInit {
  private readonly enrollment = inject(EnrollmentService);
  enrolledCourses: Course[] = [];
  ngOnInit(): void { this.enrolledCourses = this.enrollment.getEnrolledCourses(); }
}

@Component({
  selector: 'app-notification-demo', standalone: true,
  // A component provider creates a new NotificationService instance scoped to this component and descendants.
  providers: [NotificationService],
  template: `<aside class="summary">Component-scoped notification service demo: {{ message }}</aside>`
})
export class NotificationComponent {
  private readonly notifications = inject(NotificationService);
  message = 'Ready';
  constructor() { this.notifications.show(this.message); }
}

@Component({ selector: 'app-not-found', standalone: true, imports: [RouterLink], template: `<section class="panel"><h1>Page not found</h1><p>The requested page does not exist.</p><a routerLink="/">Return home</a></section>` })
export class NotFoundComponent {}

@Component({
  selector: 'app-root', standalone: true, imports: [CommonModule, HeaderComponent, RouterOutlet, NotificationComponent],
  template: `
    <app-header />
    <div class="global-spinner" *ngIf="loading$ | async">Loading…</div>
    <div class="global-notice" *ngIf="message$ | async as message">{{ message }} <button (click)="clearMessage()">Dismiss</button></div>
    <main class="shell"><router-outlet /><app-notification-demo /></main>
    <footer>Student Course Portal · Angular 20 Hands-On</footer>`
})
export class AppComponent {
  private readonly loading = inject(LoadingService);
  private readonly notifications = inject(NotificationService);
  readonly loading$ = this.loading.isLoading$;
  readonly message$ = this.notifications.message$;
  clearMessage(): void { this.notifications.clear(); }
}

export const APP_ROUTES: Routes = [
  { path: '', component: HomeComponent, pathMatch: 'full' },
  { path: 'courses', component: CoursesLayoutComponent, children: [
    { path: '', component: CourseListComponent },
    { path: ':id', component: CourseDetailComponent }
  ] },
  { path: 'profile', component: StudentProfileComponent, canActivate: [authGuard] },
  { path: 'enroll', canActivate: [authGuard], loadChildren: () => import('./features/enrollment.routes').then(module => module.ENROLLMENT_ROUTES) },
  { path: '**', component: NotFoundComponent }
];

export const APP_PROVIDERS = [
  provideRouter(APP_ROUTES),
  provideHttpClient(withInterceptors([authInterceptor, errorInterceptor, loadingInterceptor])),
  provideStore({ course: courseReducer, enrollment: enrollmentReducer }),
  provideEffects(CourseEffects),
  provideStoreDevtools({ maxAge: 25, logOnly: false })
];
