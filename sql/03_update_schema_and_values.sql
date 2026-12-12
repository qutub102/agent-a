-- ============================================================================
-- Application Portfolio Management (APM) — Schema & Value Migration Script
-- 1. Renames dbo.application_api_inventory_uploads -> dbo.api_inventory_upload
-- 2. Standardizes field values in dbo.application_form_details and
--    dbo.application_verifications to match the official APM domain values.
-- ============================================================================

USE [apm_db];
GO

-- ============================================================================
-- 1. Rename table application_api_inventory_uploads -> api_inventory_upload
-- ============================================================================
IF OBJECT_ID(N'dbo.application_api_inventory_uploads', N'U') IS NOT NULL
   AND OBJECT_ID(N'dbo.api_inventory_upload', N'U') IS NULL
BEGIN
    EXEC sp_rename N'dbo.application_api_inventory_uploads', N'api_inventory_upload';
END
GO

IF OBJECT_ID(N'dbo.PK_application_api_inventory_uploads', N'PK') IS NOT NULL
    EXEC sp_rename N'dbo.PK_application_api_inventory_uploads', N'PK_api_inventory_upload', N'OBJECT';
GO

IF OBJECT_ID(N'dbo.FK_aaiu_application_form_details', N'F') IS NOT NULL
    EXEC sp_rename N'dbo.FK_aaiu_application_form_details', N'FK_aiu_application_form_details', N'OBJECT';
GO

IF OBJECT_ID(N'dbo.FK_aaiu_users', N'F') IS NOT NULL
    EXEC sp_rename N'dbo.FK_aaiu_users', N'FK_aiu_users', N'OBJECT';
GO

IF OBJECT_ID(N'dbo.DF_aaiu_uploaded_at', N'D') IS NOT NULL
    EXEC sp_rename N'dbo.DF_aaiu_uploaded_at', N'DF_aiu_uploaded_at', N'OBJECT';
GO

IF EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = N'IX_aaiu_application_id'
      AND object_id = OBJECT_ID(N'dbo.api_inventory_upload')
)
BEGIN
    EXEC sp_rename N'dbo.api_inventory_upload.IX_aaiu_application_id', N'IX_aiu_application_id', N'INDEX';
END
GO

-- ============================================================================
-- 2. Standardize values in dbo.application_form_details
-- ============================================================================

-- Form status: only Draft and Submitted
UPDATE dbo.application_form_details
SET status = N'Submitted'
WHERE status IN (N'Approved', N'Verified');

UPDATE dbo.application_form_details
SET status = N'Draft'
WHERE status = N'Drafted';

-- Application operational status: Live | Under Construction | On Hold | Decommissioned
UPDATE dbo.application_form_details
SET application_status = CASE application_status
    WHEN N'Active' THEN N'Live'
    WHEN N'In Development' THEN N'Under Construction'
    WHEN N'Planned' THEN N'On Hold'
    WHEN N'Retired' THEN N'Decommissioned'
    ELSE application_status
END
WHERE application_status IN (N'Active', N'In Development', N'Planned', N'Retired');

-- Application type: Web Application | Standalone Product | Mobile Application
UPDATE dbo.application_form_details
SET application_type = CASE
    WHEN request_id = N'REQ-APM-1004' THEN N'Mobile Application'
    WHEN application_type = N'Web' THEN N'Web Application'
    WHEN application_type = N'SaaS' THEN N'Standalone Product'
    WHEN application_type = N'Mobile' THEN N'Mobile Application'
    ELSE application_type
END
WHERE application_type IN (N'Web', N'SaaS', N'Mobile') OR request_id = N'REQ-APM-1004';

-- MFA status: Implemented | Not Implemented | Not Applicable
UPDATE dbo.application_form_details
SET mfa_status = CASE
    WHEN request_id = N'REQ-APM-1005' THEN N'Not Applicable'
    WHEN mfa_status = N'Enabled' THEN N'Implemented'
    WHEN mfa_status = N'Disabled' THEN N'Not Implemented'
    ELSE mfa_status
END
WHERE mfa_status IN (N'Enabled', N'Disabled') OR (request_id = N'REQ-APM-1005' AND mfa_status IS NULL);

-- MFA method: Authenticate via Authenticator App | Security Question | other
UPDATE dbo.application_form_details
SET mfa_method = CASE mfa_method
    WHEN N'Azure AD Authenticator' THEN N'Authenticate via Authenticator App'
    WHEN N'Okta Verify' THEN N'Security Question'
    ELSE mfa_method
END
WHERE mfa_method IN (N'Azure AD Authenticator', N'Okta Verify');

UPDATE dbo.application_form_details
SET mfa_reason = NULL
WHERE mfa_status = N'Implemented';

-- Developed by: In-house | Third-party
UPDATE dbo.application_form_details
SET application_developed_by = CASE application_developed_by
    WHEN N'Internal' THEN N'In-house'
    WHEN N'Vendor' THEN N'Third-party'
    WHEN N'Partner' THEN N'Third-party'
    ELSE application_developed_by
END
WHERE application_developed_by IN (N'Internal', N'Vendor', N'Partner');

-- SSO enabled: Enabled | Not Enabled | Not Applicable
UPDATE dbo.application_form_details
SET sso_enabled = CASE
    WHEN request_id = N'REQ-APM-1006' AND sso_enabled IS NULL THEN N'Not Applicable'
    WHEN sso_enabled = N'Yes' THEN N'Enabled'
    WHEN sso_enabled = N'No' THEN N'Not Enabled'
    ELSE sso_enabled
END
WHERE sso_enabled IN (N'Yes', N'No') OR (request_id = N'REQ-APM-1006' AND sso_enabled IS NULL);
GO

-- ============================================================================
-- 3. Standardize & enrich values in dbo.application_verifications
-- ============================================================================
UPDATE dbo.application_verifications
SET status = N'Verified'
WHERE status = N'Approved';

UPDATE dbo.application_verifications
SET application_status = CASE application_status
    WHEN N'Active' THEN N'Live'
    WHEN N'In Development' THEN N'Under Construction'
    WHEN N'Planned' THEN N'On Hold'
    WHEN N'Retired' THEN N'Decommissioned'
    ELSE application_status
END
WHERE application_status IN (N'Active', N'In Development', N'Planned', N'Retired');

UPDATE dbo.application_verifications
SET application_type = CASE application_type
    WHEN N'Web' THEN N'Web Application'
    WHEN N'SaaS' THEN N'Standalone Product'
    WHEN N'Mobile' THEN N'Mobile Application'
    ELSE application_type
END
WHERE application_type IN (N'Web', N'SaaS', N'Mobile');

UPDATE dbo.application_verifications
SET mfa_status = CASE mfa_status
    WHEN N'Enabled' THEN N'Implemented'
    WHEN N'Disabled' THEN N'Not Implemented'
    ELSE mfa_status
END
WHERE mfa_status IN (N'Enabled', N'Disabled');

UPDATE dbo.application_verifications
SET mfa_method = CASE mfa_method
    WHEN N'Azure AD Authenticator' THEN N'Authenticate via Authenticator App'
    WHEN N'Okta Verify' THEN N'Security Question'
    ELSE mfa_method
END
WHERE mfa_method IN (N'Azure AD Authenticator', N'Okta Verify');

UPDATE dbo.application_verifications
SET application_developed_by = CASE application_developed_by
    WHEN N'Internal' THEN N'In-house'
    WHEN N'Vendor' THEN N'Third-party'
    WHEN N'Partner' THEN N'Third-party'
    ELSE application_developed_by
END
WHERE application_developed_by IN (N'Internal', N'Vendor', N'Partner');

UPDATE dbo.application_verifications
SET sso_enabled = CASE sso_enabled
    WHEN N'Yes' THEN N'Enabled'
    WHEN N'No' THEN N'Not Enabled'
    ELSE sso_enabled
END
WHERE sso_enabled IN (N'Yes', N'No');

-- Enrich seeded verification rows so all standard fields align
UPDATE dbo.application_verifications
SET owning_business = COALESCE(owning_business, N'Retail Banking'),
    application_type = COALESCE(application_type, N'Web Application'),
    mfa_status = COALESCE(mfa_status, N'Implemented'),
    mfa_method = COALESCE(mfa_method, N'Authenticate via Authenticator App'),
    application_developed_by = COALESCE(application_developed_by, N'Third-party'),
    sso_enabled = COALESCE(sso_enabled, N'Enabled')
WHERE request_id IN (N'VER-2026-001', N'VER-2026-004');

UPDATE dbo.application_verifications
SET owning_business = COALESCE(owning_business, N'Retail Banking'),
    application_type = COALESCE(application_type, N'Web Application'),
    mfa_status = COALESCE(mfa_status, N'Not Implemented'),
    application_developed_by = COALESCE(application_developed_by, N'Third-party'),
    sso_enabled = COALESCE(sso_enabled, N'Not Enabled')
WHERE request_id = N'VER-2026-002';

UPDATE dbo.application_verifications
SET owning_business = COALESCE(owning_business, N'Human Resources'),
    application_type = COALESCE(application_type, N'Standalone Product'),
    mfa_status = COALESCE(mfa_status, N'Not Applicable'),
    application_developed_by = COALESCE(application_developed_by, N'In-house'),
    sso_enabled = COALESCE(sso_enabled, N'Not Applicable')
WHERE request_id = N'VER-2026-003';
GO
