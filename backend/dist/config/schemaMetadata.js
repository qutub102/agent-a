export const ROLES = {
    APM_ADMIN: 'APM_Admin',
    PORTFOLIO_MANAGER: 'Application_Portfolio_Manager',
    IT_HEAD: 'IT_Head',
};
export const ROLE_LABELS = {
    [ROLES.APM_ADMIN]: 'APM Admin',
    [ROLES.PORTFOLIO_MANAGER]: 'Application Portfolio Manager (Business Owner)',
    [ROLES.IT_HEAD]: 'IT Head',
};
/**
 * Tables accessible per role.
 * `application_verifications` is strictly restricted to APM_Admin.
 */
export const ROLE_ALLOWED_TABLES = {
    [ROLES.APM_ADMIN]: new Set([
        'application_form_details',
        'application_implementation_partners',
        'application_verifications',
        'application_documents',
        'api_inventory_upload',
        'business_department',
        'users',
        'roles',
    ]),
    [ROLES.IT_HEAD]: new Set([
        'application_form_details',
        'application_implementation_partners',
        'application_documents',
        'api_inventory_upload',
        'business_department',
        'users',
        'roles',
    ]),
    [ROLES.PORTFOLIO_MANAGER]: new Set([
        'application_form_details',
        'application_implementation_partners',
        'application_documents',
        'api_inventory_upload',
        'business_department',
    ]),
};
/**
 * Valid fixed domain/dropdown options for APM fields.
 * Note: `owning_business` / `business_department` values are NOT hardcoded here—
 * they are loaded dynamically from `dbo.business_department` at runtime.
 */
export const APPLICATION_FIELD_OPTIONS = {
    status: ['Draft', 'Submitted'],
    application_criticality: ['Critical', 'High', 'Medium', 'Low'],
    application_status: ['Live', 'Under Construction', 'On Hold', 'Decommissioned'],
    hosting_platform: ['Azure', 'AWS', 'On-Prem'],
    application_type: ['Web Application', 'Standalone Product', 'Mobile Application'],
    mfa_status: ['Implemented', 'Not Implemented', 'Not Applicable'],
    mfa_method: ['Authenticate via Authenticator App', 'Security Question'],
    application_developed_by: ['In-house', 'Third-party'],
    sso_enabled: ['Enabled', 'Not Enabled', 'Not Applicable'],
    verification_status: ['Verified', 'Rejected', 'Pending'],
};
/**
 * Business/form fields evaluated for "Up-to-date vs Missing Info" and Portfolio Percentage.
 * Excludes internal metadata/system dates (id, request_id, status, current_step,
 * submitted_at, created_at, updated_at, DepartmentId), while explicitly including
 * `last_dpdp_assessment_date` per business rules.
 */
export const TRACKED_COMPLETENESS_FIELDS = [
    { column: 'application_name', label: 'Application Name' },
    { column: 'application_description', label: 'Application Description' },
    { column: 'application_criticality', label: 'Application Criticality' },
    { column: 'application_status', label: 'Operational Status' },
    { column: 'application_url', label: 'Application URL' },
    { column: 'user_base', label: 'User Base' },
    { column: 'owning_business', label: 'Owning Business Unit' },
    { column: 'application_business_owners', label: 'Business Owners' },
    { column: 'hosting_platform', label: 'Hosting Platform' },
    { column: 'application_type', label: 'Application Type' },
    { column: 'application_technology', label: 'Technology Stack' },
    { column: 'mfa_status', label: 'MFA Status' },
    { column: 'mfa_method', label: 'MFA Method' },
    { column: 'mfa_reason', label: 'MFA Reason' },
    { column: 'personal_data_processing', label: 'Personal Data Processing' },
    { column: 'accessible_over_internet', label: 'Accessible Over Internet' },
    { column: 'application_developed_by', label: 'Developed By' },
    { column: 'last_dpdp_assessment_date', label: 'Last DPDP Assessment Date' },
    { column: 'nda_with_partners', label: 'NDA With Partners' },
    { column: 'sso_enabled', label: 'SSO Enabled' },
];
/**
 * Complete human-readable field mapping so raw snake_case column names
 * are never exposed directly to end users.
 */
export const FIELD_DISPLAY_LABELS = {
    id: 'ID',
    request_id: 'Request ID',
    status: 'Form Status',
    current_step: 'Current Form Step',
    submitted_at: 'Submitted Date',
    created_at: 'Created Date',
    updated_at: 'Last Updated Date',
    DepartmentId: 'Department ID',
    ...Object.fromEntries(TRACKED_COMPLETENESS_FIELDS.map((f) => [f.column, f.label])),
    // application_implementation_partners
    name: 'Name',
    company: 'Partner Company',
    email_address: 'Partner Email',
    // application_verifications
    source_of_email: 'Email Source',
    intent_of_email: 'Email Intent',
    description_of_email: 'Email Summary',
    business_owner_id: 'Business Owner ID',
    selected_business_owner_name: 'Selected Business Owner',
    selected_business_owner_email: 'Selected Business Owner Email',
    verified_by_admin_email: 'Verified By Admin',
    rejection_reason: 'Rejection Reason',
    action_taken_at: 'Action Taken Date',
    matched_application_request_id: 'Matched Application Request ID',
    bo_update_status: 'Business Owner Update Status',
    // documents & api inventory
    application_id: 'Application ID',
    original_file_name: 'File Name',
    content_type: 'File Type',
    file_size: 'File Size (Bytes)',
    uploaded_by_email: 'Uploaded By',
    uploaded_at: 'Uploaded Date',
    // users & roles
    email: 'Email',
    role_id: 'Role ID',
    department: 'Department',
    is_active: 'Active Status',
    // business_department (PascalCase)
    DepartmentName: 'Department Name',
    IsActive: 'Active Status',
    CreatedAt: 'Created Date',
    UpdatedAt: 'Last Updated Date',
};
export const TABLE_SCHEMAS = {
    application_form_details: {
        description: 'Master table storing enterprise application inventory, ownership, architecture, security, and DPDP compliance details.',
        columns: [
            'id (int, PK)',
            'request_id (nvarchar(100), UNIQUE, NOT NULL) — External tracking ID used to join implementation partners & verifications',
            'status (nvarchar(50), NOT NULL) — Form workflow status: Draft, Submitted',
            'current_step (nvarchar(100), NULL)',
            'application_name (nvarchar(255), NULL)',
            'application_description (nvarchar(MAX), NULL)',
            'application_criticality (nvarchar(50), NULL) — Business impact tier: Critical, High, Medium, Low',
            'application_status (nvarchar(50), NULL) — Operational lifecycle status: Live, Under Construction, On Hold, Decommissioned',
            'application_url (nvarchar(MAX), NULL)',
            'user_base (nvarchar(100), NULL)',
            'owning_business (nvarchar(255), NULL) — Owning business unit / department name (corresponds to business_department.DepartmentName)',
            'application_business_owners (nvarchar(MAX), NULL) — Comma-separated format: "Full Name (email@domain.com), ..."',
            'hosting_platform (nvarchar(100), NULL) — Hosting platform from configured list (e.g. Azure, AWS, On-Prem)',
            'application_type (nvarchar(100), NULL) — Web Application, Standalone Product, Mobile Application',
            'application_technology (nvarchar(MAX), NULL) — Tech stack (e.g. React, Node.js, .NET, Python)',
            'mfa_status (nvarchar(100), NULL) — Implemented, Not Implemented, Not Applicable',
            'mfa_method (nvarchar(255), NULL) — e.g. Authenticate via Authenticator App, Security Question, or other MFA method',
            'mfa_reason (nvarchar(MAX), NULL)',
            'personal_data_processing (nvarchar(50), NULL)',
            'accessible_over_internet (nvarchar(50), NULL)',
            'application_developed_by (nvarchar(100), NULL) — In-house, Third-party',
            'last_dpdp_assessment_date (nvarchar(100), NULL)',
            'nda_with_partners (nvarchar(50), NULL)',
            'submitted_at (datetimeoffset(7), NULL)',
            'created_at (datetimeoffset(7), NOT NULL)',
            'updated_at (datetimeoffset(7), NOT NULL)',
            'DepartmentId (int, NULL)',
            'sso_enabled (nvarchar(50), NULL) — Enabled, Not Enabled, Not Applicable',
        ],
    },
    application_implementation_partners: {
        description: 'Vendor/developer contacts linked to an application via request_id -> application_form_details.request_id.',
        columns: [
            'id (int, PK)',
            'request_id (nvarchar(100), FK -> application_form_details.request_id)',
            'name (nvarchar(255), NOT NULL) — Developer / partner contact full name',
            'company (nvarchar(255), NOT NULL) — Partner vendor/company name (e.g. TCS, Infosys, Accenture)',
            'email_address (nvarchar(255), NOT NULL) — Partner contact email',
            'created_at (datetimeoffset(7), NOT NULL)',
        ],
    },
    application_verifications: {
        description: 'APM Admin ONLY staging and approval queue for incoming email onboarding/update requests before promotion into application_form_details.',
        columns: [
            'id (int, PK)',
            'request_id (nvarchar(100), UNIQUE, NOT NULL)',
            'application_name (nvarchar(255), NOT NULL)',
            'source_of_email (nvarchar(255), NOT NULL)',
            'intent_of_email (nvarchar(100), NOT NULL)',
            'description_of_email (nvarchar(MAX), NULL)',
            'business_owner_id (nvarchar(500), NULL)',
            'selected_business_owner_name (nvarchar(1000), NULL)',
            'selected_business_owner_email (nvarchar(1000), NULL)',
            'status (nvarchar(50), NOT NULL) — Verified, Rejected, Pending',
            'verified_by_admin_email (nvarchar(255), NULL)',
            'activity_id (nvarchar(255), NULL)',
            'rejection_reason (nvarchar(MAX), NULL)',
            'action_taken_at (datetimeoffset(7), NULL)',
            'created_at (datetimeoffset(7), NOT NULL)',
            'updated_at (datetimeoffset(7), NOT NULL)',
            'update_fields_json (nvarchar(MAX), NULL)',
            'matched_application_request_id (nvarchar(100), NULL, FK -> application_form_details.request_id)',
            'update_fields_snapshot (nvarchar(MAX), NULL)',
            'bo_update_status (nvarchar(50), NULL)',
            'message_id (nvarchar(450), NULL)',
            'internet_message_id (nvarchar(998), NULL)',
            'conversation_id (nvarchar(450), NULL)',
            'application_description (nvarchar(MAX), NULL)',
            'application_criticality (nvarchar(50), NULL) — Critical, High, Medium, Low',
            'application_status (nvarchar(50), NULL) — Live, Under Construction, On Hold, Decommissioned',
            'application_url (nvarchar(MAX), NULL)',
            'user_base (nvarchar(100), NULL)',
            'owning_business (nvarchar(255), NULL)',
            'hosting_platform (nvarchar(100), NULL)',
            'application_type (nvarchar(100), NULL) — Web Application, Standalone Product, Mobile Application',
            'application_technology (nvarchar(MAX), NULL)',
            'mfa_status (nvarchar(100), NULL) — Implemented, Not Implemented, Not Applicable',
            'mfa_method (nvarchar(255), NULL) — Authenticate via Authenticator App, Security Question, or other',
            'mfa_reason (nvarchar(MAX), NULL)',
            'personal_data_processing (nvarchar(50), NULL)',
            'accessible_over_internet (nvarchar(50), NULL)',
            'application_developed_by (nvarchar(100), NULL) — In-house, Third-party',
            'last_dpdp_assessment_date (nvarchar(100), NULL)',
            'nda_with_partners (nvarchar(50), NULL)',
            'implementation_partners (nvarchar(MAX), NULL)',
            'business_owners_json (nvarchar(MAX), NULL)',
            'extracted_metadata_json (nvarchar(MAX), NULL)',
            'sso_enabled (nvarchar(50), NULL) — Enabled, Not Enabled, Not Applicable',
        ],
    },
    application_documents: {
        description: 'General application attachments stored in Azure Blob Storage, linked via application_id -> application_form_details.id.',
        columns: [
            'id (int, PK)',
            'application_id (int, FK -> application_form_details.id)',
            'original_file_name (nvarchar(255), NOT NULL)',
            'blob_name (nvarchar(1024), NOT NULL)',
            'container_name (nvarchar(63), NOT NULL)',
            'content_type (nvarchar(255), NOT NULL)',
            'file_size (bigint, NOT NULL)',
            'uploaded_by_user_id (int, FK -> users.id)',
            'uploaded_by_email (nvarchar(255), NOT NULL)',
            'uploaded_at (datetimeoffset(7), NOT NULL)',
            'is_deleting (bit, NOT NULL)',
            'idempotency_key (nvarchar(100), NULL)',
            'idempotency_index (int, NULL)',
        ],
    },
    api_inventory_upload: {
        description: 'API inventory specification files uploaded for an application, linked via application_id -> application_form_details.id.',
        columns: [
            'id (int, PK)',
            'application_id (int, FK -> application_form_details.id)',
            'original_file_name (nvarchar(255), NOT NULL)',
            'blob_name (nvarchar(1024), NOT NULL)',
            'container_name (nvarchar(63), NOT NULL)',
            'content_type (nvarchar(255), NOT NULL)',
            'file_size (bigint, NOT NULL)',
            'uploaded_by_user_id (int, FK -> users.id)',
            'uploaded_by_email (nvarchar(255), NOT NULL)',
            'uploaded_at (datetimeoffset(7), NOT NULL)',
        ],
    },
    users: {
        description: 'Portal user directory and role assignment table.',
        columns: [
            'id (int, PK)',
            'name (nvarchar(255), NOT NULL)',
            'email (nvarchar(255), UNIQUE, NOT NULL)',
            'role_id (int, FK -> roles.id)',
            'department (nvarchar(255), NULL)',
            'is_active (bit, NOT NULL)',
            'created_at (datetimeoffset(7), NOT NULL)',
            'updated_at (datetimeoffset(7), NOT NULL)',
        ],
    },
    roles: {
        description: 'RBAC lookup table (APM_Admin, Application_Portfolio_Manager, IT_Head).',
        columns: ['id (int, PK)', 'name (nvarchar(100), UNIQUE, NOT NULL)'],
    },
    business_department: {
        description: 'Department / owning business lookup table (PascalCase columns), linked via application_form_details.DepartmentId -> business_department.DepartmentId.',
        columns: [
            'DepartmentId (int, PK)',
            'DepartmentName (nvarchar(255), NOT NULL) — Official department name stored in business_department',
            'IsActive (bit, NOT NULL)',
            'CreatedAt (datetimeoffset(7), NOT NULL)',
            'UpdatedAt (datetimeoffset(7), NOT NULL)',
        ],
    },
};
export function buildSchemaPromptForRole(role) {
    const allowed = ROLE_ALLOWED_TABLES[role] || new Set();
    const sections = [];
    for (const [tableName, meta] of Object.entries(TABLE_SCHEMAS)) {
        if (!allowed.has(tableName))
            continue;
        sections.push(`### Table: \`${tableName}\`\n${meta.description}\nColumns:\n${meta.columns.map((c) => `- ${c}`).join('\n')}`);
    }
    return sections.join('\n\n');
}
//# sourceMappingURL=schemaMetadata.js.map