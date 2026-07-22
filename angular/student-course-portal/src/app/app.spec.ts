import { By } from '@angular/platform-browser';
import { TestBed } from '@angular/core/testing';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { CourseCardComponent, CourseListComponent, CourseState, EnrollmentState, FALLBACK_COURSES } from './app';
import { EnrollmentService } from './app';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';

describe('CourseCardComponent', () => {
  let component: CourseCardComponent;
  let fixture: ReturnType<typeof TestBed.createComponent<CourseCardComponent>>;
  const enrollmentStub = { isEnrolled: () => false, toggle: jasmine.createSpy('toggle') };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CourseCardComponent],
      providers: [provideMockStore({ initialState: { course: { courses: FALLBACK_COURSES, loading: false, error: null }, enrollment: { enrolledCourseIds: [] } } }),
        { provide: EnrollmentService, useValue: enrollmentStub }]
    }).compileComponents();
    fixture = TestBed.createComponent(CourseCardComponent);
    component = fixture.componentInstance;
    component.course = FALLBACK_COURSES[0];
    fixture.detectChanges();
  });

  it('should create', () => expect(component).toBeTruthy());

  it('renders the @Input course name', () => {
    expect(fixture.debugElement.query(By.css('h3')).nativeElement.textContent).toContain('Data Structures');
  });

  it('emits the course ID when Enroll is clicked', () => {
    spyOn(component.enrollRequested, 'emit');
    fixture.debugElement.query(By.css('button')).nativeElement.click();
    expect(component.enrollRequested.emit).toHaveBeenCalledWith(1);
  });

  it('logs an input change in ngOnChanges', () => {
    spyOn(console, 'log');
    component.ngOnChanges({ course: { previousValue: null, currentValue: FALLBACK_COURSES[0], firstChange: true, isFirstChange: () => true } });
    expect(console.log).toHaveBeenCalled();
  });

  it('uses the custom credit pipe for a singular credit', () => {
    component.course = { ...FALLBACK_COURSES[0], credits: 1 };
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('1 Credit');
  });
});

describe('CourseListComponent with MockStore', () => {
  const loadedState = { course: { courses: FALLBACK_COURSES, loading: false, error: null } as CourseState, enrollment: { enrolledCourseIds: [] } as EnrollmentState };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CourseListComponent],
      providers: [
        provideMockStore({ initialState: loadedState }),
        { provide: EnrollmentService, useValue: { isEnrolled: () => false, toggle: () => undefined } },
        { provide: Router, useValue: { navigate: jasmine.createSpy('navigate') } },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({}) } } }
      ]
    }).compileComponents();
  });

  it('renders cards from the initial NgRx state', () => {
    const fixture = TestBed.createComponent(CourseListComponent);
    fixture.detectChanges();
    expect(fixture.debugElement.queryAll(By.directive(CourseCardComponent)).length).toBe(FALLBACK_COURSES.length);
  });

  it('shows the loading indicator after MockStore state changes', () => {
    const store = TestBed.inject(MockStore);
    store.setState({ course: { courses: [], loading: true, error: null }, enrollment: { enrolledCourseIds: [] } });
    const fixture = TestBed.createComponent(CourseListComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Loading courses...');
  });
});
