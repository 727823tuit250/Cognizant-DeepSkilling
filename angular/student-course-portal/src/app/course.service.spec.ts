import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { CourseService, FALLBACK_COURSES } from './app';

describe('CourseService', () => {
  let service: CourseService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule], providers: [CourseService] });
    service = TestBed.inject(CourseService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('gets courses from the expected URL', () => {
    service.getCourses().subscribe(courses => expect(courses.length).toBe(2));
    const request = httpMock.expectOne('http://localhost:3000/courses');
    expect(request.request.method).toBe('GET');
    request.flush(FALLBACK_COURSES.slice(0, 2));
  });

  it('emits a readable error after retrying failed requests', fakeAsync(() => {
    let receivedError = '';
    service.getCourses().subscribe({ error: error => receivedError = error.message });
    httpMock.expectOne('http://localhost:3000/courses').flush('failure', { status: 500, statusText: 'Server Error' });
    tick(250);
    httpMock.expectOne('http://localhost:3000/courses').flush('failure', { status: 500, statusText: 'Server Error' });
    tick(250);
    httpMock.expectOne('http://localhost:3000/courses').flush('failure', { status: 500, statusText: 'Server Error' });
    expect(receivedError).toBe('Failed to load courses. Please try again.');
  }));
});

