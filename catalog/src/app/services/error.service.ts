import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ErrorService {

  errors: string[] = [];

  constructor() { }

  /** Stores the error for the generic error message (app.component.html); details go to the console */
  showError(err: any) {

    console.error("Opendata Catalog:", err);

    if (typeof err === "string") return this.errors.push(err);

    if (typeof err == "object" && "message" in err) return this.errors.push(err.message);

    this.errors.push("Unknown error, see console");

  }
}
