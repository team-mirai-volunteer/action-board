import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mobile_flutter/core/config/supabase_config.dart';
import 'package:mobile_flutter/features/auth/domain/entities/user_profile.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

part 'user_profile_provider.g.dart';

@riverpod
Future<bool> hasUserProfile(Ref ref) async {
  final supabase = SupabaseConfig.client;
  final user = supabase.auth.currentUser;

  if (user == null) {
    return false;
  }

  try {
    final response = await supabase
        .from('private_users')
        .select('id')
        .eq('id', user.id)
        .maybeSingle();

    return response != null;
  } catch (e) {
    // エラーの場合はfalseを返す
    return false;
  }
}

@riverpod
Future<void> saveUserProfile(Ref ref, Map<String, dynamic> params) async {
  final name = params['name'] as String;
  final addressPrefecture = params['addressPrefecture'] as String;
  final dateOfBirth = params['dateOfBirth'] as DateTime;
  final xUsername = params['xUsername'] as String?;
  final avatarUrl = params['avatarUrl'] as String?;
  final supabase = SupabaseConfig.client;
  final user = supabase.auth.currentUser;

  if (user == null) {
    throw Exception('User not authenticated');
  }

  // 公開プロフィールの保存後に、登録完了の判定に使う private_users を作成する。
  await supabase.from('public_user_profiles').upsert({
    'id': user.id,
    'name': name,
    'address_prefecture': addressPrefecture,
    'x_username': xUsername,
    if (avatarUrl != null) 'avatar_url': avatarUrl,
  });
  await supabase.from('private_users').upsert({
    'id': user.id,
    'date_of_birth': dateOfBirth.toIso8601String().split('T')[0],
  });
}

@riverpod
Future<UserProfile?> getUserProfile(Ref ref) async {
  final supabase = SupabaseConfig.client;
  final user = supabase.auth.currentUser;
  
  if (user == null) {
    return null;
  }
  
  try {
    // private_users を取得
    final privateUserResponse = await supabase
        .from('private_users')
        .select('date_of_birth')
        .eq('id', user.id)
        .maybeSingle();
    
    if (privateUserResponse == null) {
      return null;
    }
    
    // user_levels を別途取得
    final userLevelResponse = await supabase
        .from('user_levels')
        .select('level, xp')
        .eq('user_id', user.id)
        .maybeSingle();
    
    // public_user_profiles から公開情報を取得
    final publicUserResponse = await supabase
        .from('public_user_profiles')
        .select('avatar_url, name, address_prefecture, x_username')
        .eq('id', user.id)
        .maybeSingle();
    
    final level = userLevelResponse?['level'] ?? 1;
    final xp = userLevelResponse?['xp'] ?? 0;
    return UserProfile(
      id: user.id,
      email: user.email ?? '',
      name: publicUserResponse?['name'] ?? '',
      displayName: publicUserResponse?['name'] ?? '',
      avatarUrl: publicUserResponse?['avatar_url'],
      addressPrefecture: publicUserResponse?['address_prefecture'] ?? '',
      dateOfBirth: DateTime.parse(privateUserResponse['date_of_birth']),
      xUsername: publicUserResponse?['x_username'],
      level: level,
      xp: xp,
    );
  } catch (e) {
    throw Exception('Failed to fetch user profile: $e');
  }
}
