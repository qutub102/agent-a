-- ============================================================================
-- Application Portfolio Management (APM) — SQL Server Database Creation Script
-- Compatible with Microsoft SQL Server (2017+ / Azure SQL)
-- ============================================================================

-- Optional: Create database if running on local SQL Server
IF DB_ID(N'apm_db') IS NULL
BEGIN
    CREATE DATABASE [apm_db];
END
GO

USE [apm_db];
GO

-- ============================================================================
-- 1. roles — Role-Based Access Control (RBAC) lookup table
-- ============================================================================
IF OBJECT_ID(N'dbo.roles', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.roles (
        id INT IDENTITY(1,1) NOT NULL,
        name NVARCHAR(100) NOT NULL,
        CONSTRAINT PK_roles PRIMARY KEY CLUSTERED (id),
        CONSTRAINT UQ_roles_name UNIQUE (name)
    );
END
GO

-- ============================================================================
-- 2. users — Portal user directory and role assignment table
-- ============================================================================
IF OBJECT_ID(N'dbo.users', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.users (
        id INT IDENTITY(1,1) NOT NULL,
        name NVARCHAR(255) NOT NULL,
        email NVARCHAR(255) NOT NULL,
        role_id INT NOT NULL,
        department NVARCHAR(255) NULL,
        is_active BIT NOT NULL CONSTRAINT DF_users_is_active DEFAULT (1),
        created_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_users_created_at DEFAULT (SYSDATETIMEOFFSET()),
        updated_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_users_updated_at DEFAULT (SYSDATETIMEOFFSET()),
        CONSTRAINT PK_users PRIMARY KEY CLUSTERED (id),
        CONSTRAINT UQ_users_email UNIQUE (email),
        CONSTRAINT FK_users_roles FOREIGN KEY (role_id) REFERENCES dbo.roles(id)
    );
END
GO

-- ============================================================================
-- 2b. business_department — Department lookup table (PascalCase columns)
-- ============================================================================
IF OBJECT_ID(N'dbo.business_department', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.business_department (
        DepartmentId INT IDENTITY(1,1) NOT NULL,
        DepartmentName NVARCHAR(255) NOT NULL,
        IsActive BIT NOT NULL CONSTRAINT DF_bd_IsActive DEFAULT (1),
        CreatedAt DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_bd_CreatedAt DEFAULT (SYSDATETIMEOFFSET()),
        UpdatedAt DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_bd_UpdatedAt DEFAULT (SYSDATETIMEOFFSET()),
        CONSTRAINT PK_business_department PRIMARY KEY CLUSTERED (DepartmentId),
        CONSTRAINT UQ_business_department_name UNIQUE (DepartmentName)
    );
END
GO

-- ============================================================================
-- 3. application_form_details — Master enterprise application inventory table
-- ============================================================================
IF OBJECT_ID(N'dbo.application_form_details', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.application_form_details (
        id INT IDENTITY(1,1) NOT NULL,
        request_id NVARCHAR(100) NOT NULL,
        status NVARCHAR(50) NOT NULL, -- Draft | Submitted
        current_step NVARCHAR(100) NULL,
        application_name NVARCHAR(255) NULL,
        application_description NVARCHAR(MAX) NULL,
        application_criticality NVARCHAR(50) NULL, -- Critical | High | Medium | Low
        application_status NVARCHAR(50) NULL, -- Live | Under Construction | On Hold | Decommissioned
        application_url NVARCHAR(MAX) NULL,
        user_base NVARCHAR(100) NULL,
        owning_business NVARCHAR(255) NULL,
        application_business_owners NVARCHAR(MAX) NULL,
        hosting_platform NVARCHAR(100) NULL,
        application_type NVARCHAR(100) NULL, -- Web Application | Standalone Product | Mobile Application
        application_technology NVARCHAR(MAX) NULL,
        mfa_status NVARCHAR(100) NULL, -- Implemented | Not Implemented | Not Applicable
        mfa_method NVARCHAR(255) NULL, -- e.g. Authenticate via Authenticator App | Security Question
        mfa_reason NVARCHAR(MAX) NULL,
        personal_data_processing NVARCHAR(50) NULL,
        accessible_over_internet NVARCHAR(50) NULL,
        application_developed_by NVARCHAR(100) NULL, -- In-house | Third-party
        last_dpdp_assessment_date NVARCHAR(100) NULL,
        nda_with_partners NVARCHAR(50) NULL,
        submitted_at DATETIMEOFFSET(7) NULL,
        created_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_afd_created_at DEFAULT (SYSDATETIMEOFFSET()),
        updated_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_afd_updated_at DEFAULT (SYSDATETIMEOFFSET()),
        owner_email NVARCHAR(255) NULL,
        owner_name NVARCHAR(255) NULL,
        DepartmentId INT NULL,
        sso_enabled NVARCHAR(50) NULL, -- Enabled | Not Enabled | Not Applicable
        CONSTRAINT PK_application_form_details PRIMARY KEY CLUSTERED (id),
        CONSTRAINT UQ_application_form_details_request_id UNIQUE (request_id),
        CONSTRAINT FK_afd_business_department FOREIGN KEY (DepartmentId)
            REFERENCES dbo.business_department(DepartmentId)
    );

    CREATE NONCLUSTERED INDEX IX_afd_status ON dbo.application_form_details (status);
    CREATE NONCLUSTERED INDEX IX_afd_owner_email ON dbo.application_form_details (owner_email);
    CREATE NONCLUSTERED INDEX IX_afd_app_name ON dbo.application_form_details (application_name);
END
GO

-- ============================================================================
-- 4. application_implementation_partners — Vendor / Developer contacts
-- ============================================================================
IF OBJECT_ID(N'dbo.application_implementation_partners', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.application_implementation_partners (
        id INT IDENTITY(1,1) NOT NULL,
        request_id NVARCHAR(100) NOT NULL,
        name NVARCHAR(255) NOT NULL,
        company NVARCHAR(255) NOT NULL,
        email_address NVARCHAR(255) NOT NULL,
        created_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_aip_created_at DEFAULT (SYSDATETIMEOFFSET()),
        CONSTRAINT PK_application_implementation_partners PRIMARY KEY CLUSTERED (id),
        CONSTRAINT FK_aip_application_form_details FOREIGN KEY (request_id)
            REFERENCES dbo.application_form_details(request_id)
            ON DELETE CASCADE
    );

    CREATE NONCLUSTERED INDEX IX_aip_request_id ON dbo.application_implementation_partners (request_id);
    CREATE NONCLUSTERED INDEX IX_aip_company ON dbo.application_implementation_partners (company);
END
GO

-- ============================================================================
-- 5. application_verifications — Staging & APM Admin approval queue
-- ============================================================================
IF OBJECT_ID(N'dbo.application_verifications', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.application_verifications (
        id INT IDENTITY(1,1) NOT NULL,
        request_id NVARCHAR(100) NOT NULL,
        application_name NVARCHAR(255) NOT NULL,
        source_of_email NVARCHAR(255) NOT NULL,
        intent_of_email NVARCHAR(100) NOT NULL,
        description_of_email NVARCHAR(MAX) NULL,
        business_owner_id NVARCHAR(500) NULL,
        selected_business_owner_name NVARCHAR(1000) NULL,
        selected_business_owner_email NVARCHAR(1000) NULL,
        status NVARCHAR(50) NOT NULL, -- Verified | Rejected | Pending
        verified_by_admin_email NVARCHAR(255) NULL,
        activity_id NVARCHAR(255) NULL,
        rejection_reason NVARCHAR(MAX) NULL,
        action_taken_at DATETIMEOFFSET(7) NULL,
        created_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_av_created_at DEFAULT (SYSDATETIMEOFFSET()),
        updated_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_av_updated_at DEFAULT (SYSDATETIMEOFFSET()),
        update_fields_json NVARCHAR(MAX) NULL,
        matched_application_request_id NVARCHAR(100) NULL,
        update_fields_snapshot NVARCHAR(MAX) NULL,
        bo_update_status NVARCHAR(50) NULL,
        message_id NVARCHAR(450) NULL,
        internet_message_id NVARCHAR(998) NULL,
        conversation_id NVARCHAR(450) NULL,
        application_description NVARCHAR(MAX) NULL,
        application_criticality NVARCHAR(50) NULL,
        application_status NVARCHAR(50) NULL,
        application_url NVARCHAR(MAX) NULL,
        user_base NVARCHAR(100) NULL,
        owning_business NVARCHAR(255) NULL,
        hosting_platform NVARCHAR(100) NULL,
        application_type NVARCHAR(100) NULL,
        application_technology NVARCHAR(MAX) NULL,
        mfa_status NVARCHAR(100) NULL,
        mfa_method NVARCHAR(255) NULL,
        mfa_reason NVARCHAR(MAX) NULL,
        personal_data_processing NVARCHAR(50) NULL,
        accessible_over_internet NVARCHAR(50) NULL,
        application_developed_by NVARCHAR(100) NULL,
        last_dpdp_assessment_date NVARCHAR(100) NULL,
        nda_with_partners NVARCHAR(50) NULL,
        implementation_partners NVARCHAR(MAX) NULL,
        business_owners_json NVARCHAR(MAX) NULL,
        extracted_metadata_json NVARCHAR(MAX) NULL,
        sso_enabled NVARCHAR(50) NULL,
        CONSTRAINT PK_application_verifications PRIMARY KEY CLUSTERED (id),
        CONSTRAINT UQ_application_verifications_request_id UNIQUE (request_id),
        CONSTRAINT FK_av_matched_application FOREIGN KEY (matched_application_request_id)
            REFERENCES dbo.application_form_details(request_id)
    );

    CREATE NONCLUSTERED INDEX IX_av_status ON dbo.application_verifications (status);
    CREATE NONCLUSTERED INDEX IX_av_matched_request_id ON dbo.application_verifications (matched_application_request_id);
END
GO

-- ============================================================================
-- 6. application_documents — General application document metadata
-- ============================================================================
IF OBJECT_ID(N'dbo.application_documents', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.application_documents (
        id INT IDENTITY(1,1) NOT NULL,
        application_id INT NOT NULL,
        original_file_name NVARCHAR(255) NOT NULL,
        blob_name NVARCHAR(1024) NOT NULL,
        container_name NVARCHAR(63) NOT NULL,
        content_type NVARCHAR(255) NOT NULL,
        file_size BIGINT NOT NULL,
        uploaded_by_user_id INT NOT NULL,
        uploaded_by_email NVARCHAR(255) NOT NULL,
        uploaded_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_ad_uploaded_at DEFAULT (SYSDATETIMEOFFSET()),
        is_deleting BIT NOT NULL CONSTRAINT DF_ad_is_deleting DEFAULT (0),
        idempotency_key NVARCHAR(100) NULL,
        idempotency_index INT NULL,
        CONSTRAINT PK_application_documents PRIMARY KEY CLUSTERED (id),
        CONSTRAINT FK_ad_application_form_details FOREIGN KEY (application_id)
            REFERENCES dbo.application_form_details(id)
            ON DELETE CASCADE,
        CONSTRAINT FK_ad_users FOREIGN KEY (uploaded_by_user_id)
            REFERENCES dbo.users(id)
    );

    CREATE NONCLUSTERED INDEX IX_ad_application_id ON dbo.application_documents (application_id);
END
GO

-- ============================================================================
-- 7. api_inventory_upload — API inventory attachment metadata
-- ============================================================================
IF OBJECT_ID(N'dbo.api_inventory_upload', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.api_inventory_upload (
        id INT IDENTITY(1,1) NOT NULL,
        application_id INT NOT NULL,
        original_file_name NVARCHAR(255) NOT NULL,
        blob_name NVARCHAR(1024) NOT NULL,
        container_name NVARCHAR(63) NOT NULL,
        content_type NVARCHAR(255) NOT NULL,
        file_size BIGINT NOT NULL,
        uploaded_by_user_id INT NOT NULL,
        uploaded_by_email NVARCHAR(255) NOT NULL,
        uploaded_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_aiu_uploaded_at DEFAULT (SYSDATETIMEOFFSET()),
        CONSTRAINT PK_api_inventory_upload PRIMARY KEY CLUSTERED (id),
        CONSTRAINT FK_aiu_application_form_details FOREIGN KEY (application_id)
            REFERENCES dbo.application_form_details(id)
            ON DELETE CASCADE,
        CONSTRAINT FK_aiu_users FOREIGN KEY (uploaded_by_user_id)
            REFERENCES dbo.users(id)
    );

    CREATE NONCLUSTERED INDEX IX_aiu_application_id ON dbo.api_inventory_upload (application_id);
END
GO
