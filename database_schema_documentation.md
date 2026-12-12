# Application Portfolio Management (APM) — Database Schema Documentation

This document outlines the relational database schema (`SQL Server`) for the Application Portfolio Management (APM) system, covering all tables reviewed along with their columns, data types, nullability rules, and cross-table relationships.

## Table of Contents

1. [`application_form_details`](#1-application_form_details)

2. [`application_implementation_partners`](#2-application_implementation_partners)

3. [`application_verifications`](#3-application_verifications)

4. [`application_documents`](#4-application_documents)

5. [`api_inventory_upload`](#5-api_inventory_upload)

6. [`users`](#6-users)

7. [`roles`](#7-roles)

8. [`business_department`](#8-business_department)

9. [Entity Relationship & Data Flow Summary](#9-entity-relationship--data-flow-summary)

## 1. `application_form_details`

Master table storing enterprise application inventory, ownership, architecture, security, and DPDP compliance details.

| Column Name | Data Type | Allow Nulls | Key / Notes | 
| ----- | ----- | ----- | ----- | 
| `id` | `int` | No | **Primary Key** | 
| `request_id` | `nvarchar(100)` | No | Unique form/request tracking identifier | 
| `status` | `nvarchar(50)` | No | Workflow status (`Draft`, `Submitted`) | 
| `current_step` | `nvarchar(100)` | Yes | Tracks multi-step form progress | 
| `application_name` | `nvarchar(255)` | Yes | Official name of the application | 
| `application_description` | `nvarchar(MAX)` | Yes | Functional summary/overview | 
| `application_criticality` | `nvarchar(50)` | Yes | Business impact tier (`Critical`, `High`, `Medium`, `Low`) | 
| `application_status` | `nvarchar(50)` | Yes | Operational lifecycle status (`Live`, `Under Construction`, `On Hold`, `Decommissioned`) | 
| `application_url` | `nvarchar(MAX)` | Yes | Application endpoint URL(s) | 
| `user_base` | `nvarchar(100)` | Yes | Target user audience or volume | 
| `owning_business` | `nvarchar(255)` | Yes | Owning business unit/vertical | 
| `application_business_owners` | `nvarchar(MAX)` | Yes | Comma-separated format: `Full Name (email@domain.com), ...` | 
| `hosting_platform` | `nvarchar(100)` | Yes | Infrastructure environment (e.g., Azure, On-Prem) | 
| `application_type` | `nvarchar(100)` | Yes | Application category (`Web Application`, `Standalone Product`, `Mobile Application`) | 
| `application_technology` | `nvarchar(MAX)` | Yes | Underlying technology stack | 
| `mfa_status` | `nvarchar(100)` | Yes | Multi-Factor Authentication status (`Implemented`, `Not Implemented`, `Not Applicable`) | 
| `mfa_method` | `nvarchar(255)` | Yes | MFA mechanism used (e.g., `Authenticate via Authenticator App`, `Security Question`) | 
| `mfa_reason` | `nvarchar(MAX)` | Yes | Justification if MFA is disabled/exempt | 
| `personal_data_processing` | `nvarchar(50)` | Yes | Indicates whether PII/personal data is processed | 
| `accessible_over_internet` | `nvarchar(50)` | Yes | Internet exposure indicator | 
| `application_developed_by` | `nvarchar(100)` | Yes | Development source (`In-house`, `Third-party`) | 
| `last_dpdp_assessment_date` | `nvarchar(100)` | Yes | Last DPDP compliance assessment date | 
| `nda_with_partners` | `nvarchar(50)` | Yes | Partner NDA status | 
| `submitted_at` | `datetimeoffset(7)` | Yes | Timestamp when form was submitted | 
| `created_at` | `datetimeoffset(7)` | No | Record creation timestamp | 
| `updated_at` | `datetimeoffset(7)` | No | Last record modification timestamp | 
| `owner_email` | `nvarchar(255)` | Yes | Primary owner email address | 
| `owner_name` | `nvarchar(255)` | Yes | Primary owner full name | 
| `DepartmentId` | `int` | Yes | Foreign Key reference to `business_department.DepartmentId` | 
| `sso_enabled` | `nvarchar(50)` | Yes | Single Sign-On enablement status (`Enabled`, `Not Enabled`, `Not Applicable`) | 

## 2. `application_implementation_partners`

Normalized child table storing vendor/implementation partner contacts linked to an application request via `request_id`.

| Column Name | Data Type | Allow Nulls | Key / Notes | 
| ----- | ----- | ----- | ----- | 
| `id` | `int` | No | **Primary Key** | 
| `request_id` | `nvarchar(100)` | No | References `application_form_details.request_id` | 
| `name` | `nvarchar(255)` | No | Partner contact full name | 
| `company` | `nvarchar(255)` | No | Partner vendor/organization name | 
| `email_address` | `nvarchar(255)` | No | Partner contact email address | 
| `created_at` | `datetimeoffset(7)` | No | Record creation timestamp | 

## 3. `application_verifications`

Staging and admin approval queue for incoming email-parsed onboarding/update requests before promotion into `application_form_details` and `application_implementation_partners`.

| Column Name | Data Type | Allow Nulls | Key / Notes | 
| ----- | ----- | ----- | ----- | 
| `id` | `int` | No | **Primary Key** | 
| `request_id` | `nvarchar(100)` | No | Verification request tracking ID | 
| `application_name` | `nvarchar(255)` | No | Name of the application being created or updated | 
| `source_of_email` | `nvarchar(255)` | No | Sender email address / origin | 
| `intent_of_email` | `nvarchar(100)` | No | Classified intent of the incoming email | 
| `description_of_email` | `nvarchar(MAX)` | Yes | Extracted summary/body of the email | 
| `business_owner_id` | `nvarchar(500)` | Yes | Matched business owner identifier(s) | 
| `selected_business_owner_name` | `nvarchar(1000)` | Yes | Selected business owner full name | 
| `selected_business_owner_email` | `nvarchar(1000)` | Yes | Selected business owner email address | 
| `status` | `nvarchar(50)` | No | Verification queue status (`Verified`, `Rejected`, `Pending`) | 
| `verified_by_admin_email` | `nvarchar(255)` | Yes | Email of the `APM_Admin` who took action | 
| `activity_id` | `nvarchar(255)` | Yes | Workflow/bot activity correlation ID | 
| `rejection_reason` | `nvarchar(MAX)` | Yes | Reason provided if verification was rejected | 
| `action_taken_at` | `datetimeoffset(7)` | Yes | Timestamp of admin approval/rejection | 
| `created_at` | `datetimeoffset(7)` | No | Record creation timestamp | 
| `updated_at` | `datetimeoffset(7)` | No | Last record update timestamp | 
| `update_fields_json` | `nvarchar(MAX)` | Yes | JSON payload of proposed field updates | 
| `matched_application_request_id` | `nvarchar(100)` | Yes | Existing `request_id` in `application_form_details` | 
| `update_fields_snapshot` | `nvarchar(MAX)` | Yes | JSON before/after snapshot of modified fields | 
| `bo_update_status` | `nvarchar(50)` | Yes | Business owner update/confirmation status | 
| `message_id` | `nvarchar(450)` | Yes | Mailbox/Graph API message identifier | 
| `internet_message_id` | `nvarchar(998)` | Yes | RFC 5322 `Message-ID` header | 
| `conversation_id` | `nvarchar(450)` | Yes | Email thread/conversation identifier | 
| `application_description` | `nvarchar(MAX)` | Yes | Staged application description | 
| `application_criticality` | `nvarchar(50)` | Yes | Staged criticality tier | 
| `application_status` | `nvarchar(50)` | Yes | Staged operational status | 
| `application_url` | `nvarchar(MAX)` | Yes | Staged application URL | 
| `user_base` | `nvarchar(100)` | Yes | Staged user base | 
| `owning_business` | `nvarchar(255)` | Yes | Staged owning business unit | 
| `hosting_platform` | `nvarchar(100)` | Yes | Staged hosting platform | 
| `application_type` | `nvarchar(100)` | Yes | Staged application type | 
| `application_technology` | `nvarchar(MAX)` | Yes | Staged technology stack | 
| `mfa_status` | `nvarchar(100)` | Yes | Staged MFA status | 
| `mfa_method` | `nvarchar(255)` | Yes | Staged MFA method | 
| `mfa_reason` | `nvarchar(MAX)` | Yes | Staged MFA exemption reason | 
| `personal_data_processing` | `nvarchar(50)` | Yes | Staged personal data processing flag | 
| `accessible_over_internet` | `nvarchar(50)` | Yes | Staged internet accessibility flag | 
| `application_developed_by` | `nvarchar(100)` | Yes | Staged development source | 
| `last_dpdp_assessment_date` | `nvarchar(100)` | Yes | Staged last DPDP assessment date | 
| `nda_with_partners` | `nvarchar(50)` | Yes | Staged partner NDA status | 
| `implementation_partners` | `nvarchar(MAX)` | Yes | Staged implementation partners payload | 
| `business_owners_json` | `nvarchar(MAX)` | Yes | Staged JSON array of business owners | 
| `extracted_metadata_json` | `nvarchar(MAX)` | Yes | Raw AI/parser extracted metadata JSON | 
| `sso_enabled` | `nvarchar(50)` | Yes | Staged SSO enablement status | 

## 4. `application_documents`

Metadata catalog for general application documents stored in Azure Blob Storage.

| Column Name | Data Type | Allow Nulls | Key / Notes | 
| ----- | ----- | ----- | ----- | 
| `id` | `int` | No | **Primary Key** | 
| `application_id` | `int` | No | References `application_form_details.id` | 
| `original_file_name` | `nvarchar(255)` | No | Original uploaded filename | 
| `blob_name` | `nvarchar(1024)` | No | Full blob path inside Azure Storage | 
| `container_name` | `nvarchar(63)` | No | Azure Blob Storage container name | 
| `content_type` | `nvarchar(255)` | No | File MIME type | 
| `file_size` | `bigint` | No | File size in bytes | 
| `uploaded_by_user_id` | `int` | No | References `users.id` | 
| `uploaded_by_email` | `nvarchar(255)` | No | Uploader email snapshot | 
| `uploaded_at` | `datetimeoffset(7)` | No | Upload timestamp | 
| `is_deleting` | `bit` | No | Soft-delete / in-progress Azure blob cleanup flag | 
| `idempotency_key` | `nvarchar(100)` | Yes | Retry deduplication token | 
| `idempotency_index` | `int` | Yes | File sequence index within a batch upload | 

## 5. `api_inventory_upload`

Metadata catalog for API inventory files (e.g., spreadsheets or specs) uploaded to Azure Blob Storage for an application.

| Column Name | Data Type | Allow Nulls | Key / Notes | 
| ----- | ----- | ----- | ----- | 
| `id` | `int` | No | **Primary Key** | 
| `application_id` | `int` | No | References `application_form_details.id` | 
| `original_file_name` | `nvarchar(255)` | No | Original uploaded filename | 
| `blob_name` | `nvarchar(1024)` | No | Full blob path inside Azure Storage | 
| `container_name` | `nvarchar(63)` | No | Azure Blob Storage container name | 
| `content_type` | `nvarchar(255)` | No | File MIME type | 
| `file_size` | `bigint` | No | File size in bytes | 
| `uploaded_by_user_id` | `int` | No | References `users.id` | 
| `uploaded_by_email` | `nvarchar(255)` | No | Uploader email snapshot | 
| `uploaded_at` | `datetimeoffset(7)` | No | Upload timestamp | 

## 6. `users`

Portal user directory and role assignment table.

| Column Name | Data Type | Allow Nulls | Key / Notes | 
| ----- | ----- | ----- | ----- | 
| `id` | `int` | No | **Primary Key** | 
| `name` | `nvarchar(255)` | No | User full display name | 
| `email` | `nvarchar(255)` | No | Corporate login email address | 
| `role_id` | `int` | No | References `roles.id` | 
| `department` | `nvarchar(255)` | Yes | User's department name | 
| `is_active` | `bit` | No | Account active status flag | 
| `created_at` | `datetimeoffset(7)` | No | Record creation timestamp | 
| `updated_at` | `datetimeoffset(7)` | No | Last record update timestamp | 

## 7. `roles`

Role-Based Access Control (RBAC) lookup table.

| Column Name | Data Type | Allow Nulls | Key / Notes | 
| ----- | ----- | ----- | ----- | 
| `id` | `int` | No | **Primary Key** | 
| `name` | `nvarchar(100)` | No | Unique role identifier name | 

### Configured Roles

1. `APM_Admin`

2. `Application_Portfolio_Manager`

3. `IT_Head`

## 8. `business_department`

Department lookup table (uses PascalCase column naming, matching `application_form_details.DepartmentId`).

| Column Name | Data Type | Allow Nulls | Key / Notes | 
| ----- | ----- | ----- | ----- | 
| `DepartmentId` | `int` | No | **Primary Key** | 
| `DepartmentName` | `nvarchar(255)` | No | Official department name | 
| `IsActive` | `bit` | No | Department active status flag | 
| `CreatedAt` | `datetimeoffset(7)` | No | Record creation timestamp | 
| `UpdatedAt` | `datetimeoffset(7)` | No | Last record update timestamp | 

## 9. Entity Relationship & Data Flow Summary

* **Core Application Record:** `application_form_details` is the central entity, identified internally by `id` (`int`) and externally/across workflows by `request_id` (`nvarchar(100)`).

* **String-Keyed (`request_id`) Relationships:**

  * `application_verifications.matched_application_request_id` $\rightarrow$ `application_form_details.request_id` (stages incoming email updates before promotion).

  * `application_implementation_partners.request_id` $\rightarrow$ `application_form_details.request_id` (1-to-many vendor contacts).

* **Integer-Keyed (`application_id` / `DepartmentId`) Relationships:**

  * `application_form_details.DepartmentId` $\rightarrow$ `business_department.DepartmentId` (department / owning business lookup).

  * `application_documents.application_id` $\rightarrow$ `application_form_details.id` (1-to-many general attachments).

  * `api_inventory_upload.application_id` $\rightarrow$ `application_form_details.id` (1-to-many API inventory files).

* **User & Role Relationships:**

  * `users.role_id` $\rightarrow$ `roles.id` (`APM_Admin`, `Application_Portfolio_Manager`, `IT_Head`).

  * `application_documents.uploaded_by_user_id` & `api_inventory_upload.uploaded_by_user_id` $\rightarrow$ `users.id`.