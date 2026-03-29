import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent {
  registerForm: FormGroup;
  error: string | null = null;
  loading = false;
  locating = false;
  locationSuccess = false;
  departments = ['Public Works', 'Sanitation', 'Water Dept', 'Electricity board', 'Healthcare'];

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.registerForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(4)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      email: ['', [Validators.required, Validators.email]],
      role: ['CITIZEN', Validators.required],
      phone: [''],
      department: [''],
      latitude: [null],
      longitude: [null]
    });

    this.registerForm.get('role')?.valueChanges.subscribe((role: string) => {
      this.applyRoleValidators(role);
      this.error = null;
    });

    this.applyRoleValidators(this.registerForm.get('role')?.value || 'CITIZEN');
  }

  private applyRoleValidators(role: string) {
    const normalizedRole = (role || 'CITIZEN').toUpperCase();
    const phoneCtrl = this.registerForm.get('phone');
    const departmentCtrl = this.registerForm.get('department');
    const latitudeCtrl = this.registerForm.get('latitude');
    const longitudeCtrl = this.registerForm.get('longitude');

    if (normalizedRole === 'OFFICER') {
      phoneCtrl?.setValidators([Validators.required]);
      departmentCtrl?.setValidators([Validators.required]);
      latitudeCtrl?.setValidators([Validators.required]);
      longitudeCtrl?.setValidators([Validators.required]);
    } else {
      phoneCtrl?.clearValidators();
      departmentCtrl?.clearValidators();
      latitudeCtrl?.clearValidators();
      longitudeCtrl?.clearValidators();
      this.locationSuccess = false;
      this.registerForm.patchValue({ latitude: null, longitude: null });
    }

    phoneCtrl?.updateValueAndValidity({ emitEvent: false });
    departmentCtrl?.updateValueAndValidity({ emitEvent: false });
    latitudeCtrl?.updateValueAndValidity({ emitEvent: false });
    longitudeCtrl?.updateValueAndValidity({ emitEvent: false });
  }

  detectLocation() {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    this.locating = true;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        this.registerForm.patchValue({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        });
        this.locating = false;
        this.locationSuccess = true;
      },
      (error) => {
        alert('Unable to capture location. Please try again.');
        this.locating = false;
      }
    );
  }

  onSubmit() {
    if (this.registerForm.valid) {
      const role = ((this.registerForm.value.role || 'CITIZEN') as string).toUpperCase();
      const payload = {
        ...this.registerForm.value,
        role,
        username: (this.registerForm.value.username || '').trim(),
        email: (this.registerForm.value.email || '').trim().toLowerCase(),
        phone: (this.registerForm.value.phone || '').trim(),
        department: (this.registerForm.value.department || '').trim(),
        latitude: this.registerForm.value.latitude ?? null,
        longitude: this.registerForm.value.longitude ?? null
      };

      this.loading = true;
      this.error = null;
      this.authService.register(payload).subscribe({
        next: () => {
          this.router.navigate(['/login']);
        },
        error: (err: HttpErrorResponse) => {
          if (err.status === 0) {
            this.error = 'Cannot connect to backend server on port 9090. Please ensure backend is running.';
          } else {
            this.error = err?.error?.error || err?.error?.message || err?.message || 'Registration failed. Please check your details and try again.';
          }
          this.loading = false;
        }
      });
    }
  }
}
