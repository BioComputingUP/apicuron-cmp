import { Component, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-navbar',
  standalone: true,
  templateUrl: './dashboard-navbar.component.html',
})
export class DashboardNavbarComponent {
  @Output() logout = new EventEmitter<void>();
  dropdownOpen = false;

  toggleDropdown() {
    this.dropdownOpen = !this.dropdownOpen;
  }

  onLogout() {
    this.logout.emit();
  }
}
