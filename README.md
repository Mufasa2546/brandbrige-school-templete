# SchoolSphere Platform

Build a modern, production-ready multi-tenant School Website Platform for Brandbridge that will be used to create websites for many different schools from one codebase.

The platform should NOT be hardcoded for one school. Instead, every school website should load its own information from a School Configuration.

=========================

GENERAL REQUIREMENTS

=========================

Create a beautiful, premium, mobile-first responsive design suitable for primary schools, secondary schools, colleges and private schools.

Use clean animations, professional typography, accessibility best practices, and fast loading.

The platform must be structured so that adding a new school requires changing configuration values rather than rebuilding the website.

=========================

SCHOOL CONFIGURATION

=========================

Create a School Configuration section containing editable fields including:

- School Name

- Short Name

- Motto

- Logo

- Favicon

- Primary Color

- Secondary Color

- Accent Color

- Address

- Phone Number

- WhatsApp

- Email

- Website

- Principal Name

- Principal Message

- Vice Principal

- School History

- Mission

- Vision

- School Values

- Curriculum (ZIMSEC/Cambridge/Other)

- School Type

- Opening Hours

- Google Maps Location

- Hero Images

- Gallery Images

- Facebook

- Instagram

- LinkedIn

- YouTube

- TikTok

Every page throughout the website must automatically use these configuration values.

=========================

PUBLIC WEBSITE PAGES

=========================

Create:

Home

About Us

Admissions

Academics

Departments

Staff

School Leadership

Gallery

News

Events

Downloads

Calendar

Sports

Clubs

Achievements

FAQs

Contact

Privacy Policy

Terms

=========================

HOMEPAGE

=========================

Homepage should include:

Large hero slider

School logo

Call-to-action buttons

Principal welcome section

Latest news

Upcoming events

Quick links

Academic programmes

Student life

Achievements

Testimonials

Gallery preview

Contact section

Footer

=========================

ADMIN DASHBOARD

=========================

Create a secure Admin Dashboard.

Admin users should be able to manage:

School Profile

Logo

Theme Colours

Homepage Content

News

Events

Gallery

Downloads

Staff Members

Departments

Admissions Information

Contact Details

Social Media

SEO Settings

Homepage Banners

Announcements

Documents

=========================

MULTI TENANT SUPPORT

=========================

Design the platform as multi-tenant.

Each school should have its own:

Profile

Branding

Theme

Logo

Content

News

Gallery

Staff

Downloads

Events

Settings

Database records

No school's data should appear on another school's website.

=========================

DATABASE DESIGN

=========================

Design database tables for:

Schools

Users

Staff

Departments

News

Events

Gallery

Documents

Testimonials

Admissions

Settings

Every table should contain a School ID to separate schools.

=========================

THEME CUSTOMIZATION

=========================

Each school should have independent:

Logo

Primary Colour

Secondary Colour

Accent Colour

Fonts

Homepage Images

Hero Banner

Footer

Contact Information

=========================

DOMAIN SUPPORT

=========================

The system must be built so that multiple domains can point to the same application.

Examples:

schoolone.ac.zw

schooltwo.ac.zw

schoolthree.ac.zw

When a visitor opens a domain, automatically load the correct school's branding and content.

=========================

SEO

=========================

Generate SEO metadata per school including:

Meta title

Meta description

Keywords

Open Graph

Twitter Cards

Structured Data

Sitemap

Robots.txt

=========================

SECURITY

=========================

Implement:

Role-based authentication

Secure Admin Login

Protected Dashboard

Input validation

Image upload validation

Audit logs

=========================

PERFORMANCE

=========================

Optimize for:

Fast loading

Image optimization

Caching

Responsive design

Lazy loading

Accessibility

=========================

BRANDBRIDGE

=========================

Brandbridge is the platform owner.

Create a hidden Super Admin Dashboard for Brandbridge only.

Super Admin can:

Create new schools

Delete schools

Suspend schools

Activate schools

Assign domains

Manage subscriptions

View analytics

Reset passwords

Manage all users

View storage usage

View traffic statistics

Manage hosting information

Manage invoices

Manage payments

=========================

SUBSCRIPTIONS

=========================

Build subscription management.

Packages:

Bronze

Silver

Gold

Enterprise

Each package should have configurable features that Brandbridge can modify.

=========================

FUTURE READY

=========================

Design the architecture so future modules can be added without redesigning the platform, including:

Student Portal

Parent Portal

Teacher Portal

Fee Payments

Online Admissions

Timetable

Results

Library

Transport

Hostel

Learning Management System (LMS)

SMS Notifications

Email Notifications

Mobile App Integration

AI Chatbot

=========================

FINAL REQUIREMENT

=========================

Write clean, modular, reusable code.

Separate components logically.

Avoid hardcoding any school information.

Everything must be driven by configuration and database records.

The final result should be a scalable SaaS platform owned by Brandbridge that can support hundreds of schools from one codebase while each school appears to have its own independent website and administration.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://campus-bridge-cloud.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/6b568f57-16b5-4e0e-9170-2168c5c9d722).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
