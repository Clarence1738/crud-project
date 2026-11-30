<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Removes the legacy shipment (transport) module: its tables, the documents link to a
 * shipment, and its record-revision counter. The data was exported to
 * storage/app/private/backups before this ran on the local database.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('transport_status_events');

        if (Schema::hasColumn('documents', 'transport_id')) {
            Schema::table('documents', function (Blueprint $table): void {
                $table->dropForeign(['transport_id']);
                $table->dropIndex(['transport_id']);
                $table->dropColumn('transport_id');
            });
        }

        Schema::dropIfExists('transports');
        DB::table('record_revisions')->where('resource', 'transports')->delete();

        // SQLite (the test database) rebuilds a table to drop a foreign key, which drops its
        // triggers. Recreate the document revision triggers there. PostgreSQL keeps them.
        if (DB::getDriverName() === 'sqlite') {
            $bump = fn (string $row): string => "INSERT INTO record_revisions (user_id, resource, revision)
                VALUES ({$row}.user_id, 'documents', 1)
                ON CONFLICT (user_id, resource) DO UPDATE SET revision = revision + 1;";
            foreach (['INSERT' => 'NEW', 'UPDATE' => 'OLD', 'DELETE' => 'OLD'] as $event => $row) {
                DB::unprepared("CREATE TRIGGER IF NOT EXISTS track_documents_{$event} AFTER {$event} ON documents
                    BEGIN {$bump($row)} END");
            }
            DB::unprepared("CREATE TRIGGER IF NOT EXISTS track_documents_new_owner AFTER UPDATE OF user_id ON documents
                WHEN NEW.user_id <> OLD.user_id BEGIN {$bump('NEW')} END");
        }
    }

    public function down(): void
    {
        throw new RuntimeException(
            'The shipment module was removed on purpose. Restore it from git history and the CSV backup in storage/app/private/backups.'
        );
    }
};
