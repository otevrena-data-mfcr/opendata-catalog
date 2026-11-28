import { LocationStrategy, HashLocationStrategy } from '@angular/common';
import { BrowserModule } from '@angular/platform-browser';
import { NgModule, DoBootstrap, Injector, ErrorHandler } from '@angular/core';
import { createCustomElement } from '@angular/elements';

// import { HighlightModule, HIGHLIGHT_OPTIONS } from "ngx-highlightjs";

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';

import { GlobalErrorHandler } from "./error-handlers/global-error-handler";

/* PAGES */
import { DatasetListComponent } from './pages/dataset-list/dataset-list.component';
import { DatasetViewComponent } from './pages/dataset-view/dataset-view.component';
import { NotFoundComponent } from './pages/not-found/not-found.component';

/* COMPONENTS */
import { DatasetResultComponent } from './components/dataset-result/dataset-result.component';
import { FilterPanelComponent } from './components/filter-panel/filter-panel.component';
import { DistributionFileComponent } from './components/distribution-file/distribution-file.component';
import { DataPreviewCodeComponent } from './components/data-preview-code/data-preview-code.component';
import { DatasetMetadataComponent } from './components/dataset-metadata/dataset-metadata.component';
import { PageHeaderComponent } from './components/page-header/page-header.component';
import { IconComponent } from './components/icon/icon.component';
import { LoadErrorComponent } from './components/load-error/load-error.component';
import { MessageComponent } from './components/message/message.component';
import { SkeletonListComponent } from './components/skeleton-list/skeleton-list.component';


@NgModule({
    declarations: [
        AppComponent,
        DatasetListComponent,
        DatasetViewComponent,
        NotFoundComponent,
        DistributionFileComponent,
        DatasetResultComponent,
        FilterPanelComponent,
        DataPreviewCodeComponent,
        DatasetMetadataComponent,
        PageHeaderComponent,
        IconComponent,
        LoadErrorComponent,
        MessageComponent,
        SkeletonListComponent,
    ],
    imports: [
        BrowserModule,
        AppRoutingModule,
    ],
    providers: [
        { provide: LocationStrategy, useClass: HashLocationStrategy },
        { provide: ErrorHandler, useClass: GlobalErrorHandler }
    ]
})
export class AppModule implements DoBootstrap {

  constructor(private injector: Injector) { }

  ngDoBootstrap() {
    // using createCustomElement from angular package it will convert angular component to stander web component
    const el = createCustomElement(AppComponent, {
      injector: this.injector
    });

    // using built in the browser to create your own custome element name
    customElements.define('opendata-catalog', el);
  }

}
